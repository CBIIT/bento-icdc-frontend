import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useSelector } from 'react-redux';
import { useQuery } from '@apollo/client';
import type { RouteComponentProps } from 'react-router-dom';
import {
  GET_FILES_ID_BY_NAME,
  GET_JBROWSE_REFERENCES,
  FILE_TYPE_BAI,
  FILE_TYPE_BAM,
  FILE_TYPE_VCF,
  FILE_TYPE_VCF_INDEX,
  FILE_TYPE_VCF_EXTENSION,
  jBrowseOptions,
} from '../../bento/JBrowseData';
import { Typography } from '../../components/Wrappers/Wrappers';
import ErrorPage from '../error/Error';
import { useJbrowseFileUrls } from './useJbrowseFileUrls';
import {
  loadReferenceCatalog,
  resolveSelectedReferences,
  type ReferenceRow,
  type ResolvedReference,
} from './referenceCatalog';
import JbrowseDetailView from './JbrowseDetailView';
import { SkeletonLoader } from '../../components/Skeleton';

type FileRow = {
  file_name?: string | null;
  file_uuid?: string | null;
  study_code?: string | null;
};
type SelectedFile = FileRow & { file_name: string; file_uuid: string };
type SelectionState = {
  jbrowseView?: { jbrowseFiles?: { filesName?: string[] | null } };
};
type Catalog = Awaited<ReturnType<typeof loadReferenceCatalog>>['catalog'];
type ReferenceResolution = {
  error: string | null;
  resolvedReferences?: ResolvedReference[];
};
type FileUrls = NonNullable<ReturnType<typeof useJbrowseFileUrls>['data']>;

const getSelectedFiles = ({ jbrowseView }: SelectionState) => {
  const selected = jbrowseView?.jbrowseFiles?.filesName;
  if (selected) return selected;

  const stored = localStorage.getItem('jbrowseFiles');
  if (stored === null) return null;

  const files: unknown = JSON.parse(stored);
  if (files === null) return null;
  if (Array.isArray(files) && files.every(file => typeof file === 'string')) {
    return files;
  }
  throw new Error('Stored JBrowse selection must be a list of file names.');
};

const JbrowseController = ({
  match,
}: Pick<RouteComponentProps<{ diplayMode: string }>, 'match'>) => {
  const { params } = match;
  const allFiles = useSelector(getSelectedFiles);

  /**
   * 1. Generate possible jbrowse index files
   * 2. result set include valid and invalid index files which is use for retriving files uuid
   * 3. if file name is valid it will return index file url for Jbrowse
   */
  const generateIndexFile = (selectedFiles: string[]) => {
    const files: string[] = [];
    const vcfFiles1 = selectedFiles.filter(item =>
      item.includes(FILE_TYPE_VCF_EXTENSION)
    );
    const bamFiles1 = selectedFiles.filter(item =>
      item.includes(FILE_TYPE_BAM)
    );
    vcfFiles1.forEach(fileName => {
      files.push(fileName);
      files.push(`${fileName}.${FILE_TYPE_VCF_INDEX}`);
    });
    bamFiles1.forEach(fileName => {
      files.push(fileName);
      files.push(`${fileName}.${FILE_TYPE_BAI}`);
      files.push(`${fileName}`.replace(`${FILE_TYPE_BAM}`, `${FILE_TYPE_BAI}`));
    });
    return files;
  };

  const generateFiles = generateIndexFile(allFiles || []);
  const { loading, error, data, refetch } = useQuery<
    { fileIdsFromFileName?: (FileRow | null)[] | null },
    { file_name: string[] }
  >(GET_FILES_ID_BY_NAME, {
    variables: { file_name: generateFiles },
    skip: generateFiles.length === 0,
  });
  const fileRows = data?.fileIdsFromFileName;
  const files = useMemo(
    () =>
      Array.isArray(fileRows)
        ? fileRows.filter(
            (file): file is SelectedFile =>
              typeof file?.file_name === 'string' &&
              typeof file.file_uuid === 'string' &&
              file.file_uuid.trim().length > 0
          )
        : [],
    [fileRows]
  );

  const { studyCodes, fileFormats, selectedStudyFormats, missingStudyCode } =
    useMemo(() => {
      const studyCodeSet = new Set<string>();
      const fileFormatSet = new Set<string>();
      let missingStudyCode = false;
      const selectedStudyFormatsByKey = new Map<
        string,
        Parameters<typeof resolveSelectedReferences>[0][number]
      >();
      if (!loading && !error) {
        const filesByName = new Map(files.map(file => [file.file_name, file]));
        for (const fileName of allFiles || []) {
          let fileFormat;
          if (fileName.endsWith(`.${FILE_TYPE_BAM}`)) {
            fileFormat = FILE_TYPE_BAM.toUpperCase();
          } else if (
            fileName.endsWith(`.${FILE_TYPE_VCF}.${FILE_TYPE_VCF_EXTENSION}`)
          ) {
            fileFormat = FILE_TYPE_VCF.toUpperCase();
          } else {
            continue;
          }
          const file = filesByName.get(fileName);
          if (!file?.study_code?.trim()) {
            missingStudyCode = true;
            continue;
          }
          const studyCode = file.study_code.trim();
          studyCodeSet.add(studyCode);
          fileFormatSet.add(fileFormat);
          selectedStudyFormatsByKey.set(`${studyCode}:${fileFormat}`, {
            studyCode,
            fileFormat,
          });
        }
      }

      return {
        studyCodes: [...studyCodeSet],
        fileFormats: [...fileFormatSet],
        selectedStudyFormats: [...selectedStudyFormatsByKey.values()],
        missingStudyCode,
      };
    }, [allFiles, files, error, loading]);
  const {
    data: referenceData,
    loading: referenceLoading,
    error: referenceError,
    refetch: refetchReferences,
  } = useQuery<
    { jbrowseReferences?: ReferenceRow[] | null },
    { study_code: string[]; file_format: string[] }
  >(GET_JBROWSE_REFERENCES, {
    variables: { study_code: studyCodes, file_format: fileFormats },
    skip: studyCodes.length === 0 || missingStudyCode,
  });
  const [catalogRetry, setCatalogRetry] = useState(0);
  const [referenceCatalog, setReferenceCatalog] = useState<Catalog | null>(
    null
  );
  const [catalogLoadError, setCatalogLoadError] = useState<unknown>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line no-console -- Keep the metadata visible during reference resolution.
    if (referenceData) {
      // eslint-disable-next-line no-console -- Keep the metadata visible during reference resolution.
      console.log('JBrowse references:', referenceData.jbrowseReferences);
    }
    if (referenceError) {
      console.error('Unable to load JBrowse references.', referenceError);
      toast.error('Unable to load JBrowse reference metadata.', {
        id: 'jbrowse-reference-metadata-error',
        duration: Infinity,
        action: {
          label: 'Retry',
          onClick: () => {
            toast.dismiss('jbrowse-reference-metadata-error');
            void refetchReferences().catch(() => undefined);
          },
        },
      });
    }
    return () => {
      toast.dismiss('jbrowse-reference-metadata-error');
    };
  }, [referenceData, referenceError, refetchReferences]);

  useEffect(() => {
    if (referenceError || !referenceData?.jbrowseReferences?.length) {
      return undefined;
    }

    let active = true;
    const message = 'Unable to load the JBrowse reference catalog.';
    setCatalogLoading(true);
    setCatalogLoadError(null);
    loadReferenceCatalog()
      .then(({ manifest, catalog }) => {
        if (!active) return;
        // eslint-disable-next-line no-console -- Keep the catalog visible during reference resolution.
        console.log('JBrowse catalog manifest:', manifest);
        // eslint-disable-next-line no-console -- Keep the catalog visible during reference resolution.
        console.log('JBrowse reference catalog:', catalog);
        setReferenceCatalog(catalog);
      })
      .catch(catalogError => {
        if (!active) return;
        console.error(message, catalogError);
        setCatalogLoadError(catalogError);
        toast.error(message, {
          id: message,
          duration: Infinity,
          action: {
            label: 'Retry',
            onClick: () => {
              toast.dismiss(message);
              setCatalogLoadError(null);
              setCatalogRetry(retry => retry + 1);
            },
          },
        });
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
      toast.dismiss(message);
    };
  }, [referenceData, referenceError, catalogRetry]);

  const referenceResolution = useMemo<ReferenceResolution | null>(() => {
    if (selectedStudyFormats.length === 0) return null;
    if (referenceError) {
      return { error: 'Unable to load JBrowse reference metadata.' };
    }
    if (referenceLoading) return null;

    const referenceRows = referenceData?.jbrowseReferences;
    if (!Array.isArray(referenceRows) || referenceRows.length === 0) {
      return {
        error:
          'No JBrowse reference mappings were found for the selected files.',
      };
    }
    if (catalogLoadError) {
      return { error: 'Unable to load the JBrowse reference catalog.' };
    }
    if (!referenceCatalog) return null;

    return resolveSelectedReferences(
      selectedStudyFormats,
      referenceRows,
      referenceCatalog
    );
  }, [
    selectedStudyFormats,
    referenceLoading,
    referenceError,
    referenceData,
    catalogLoadError,
    referenceCatalog,
  ]);

  useEffect(() => {
    if (referenceResolution?.resolvedReferences) {
      // eslint-disable-next-line no-console -- Keep the result visible during reference resolution.
      console.log(
        'Resolved JBrowse references:',
        referenceResolution.resolvedReferences
      );
    }
  }, [referenceResolution]);

  const formatFiles = (files: FileUrls, selectedFiles: string[]) => {
    const formatedFiles: FileUrls[] = [];
    selectedFiles.forEach(item => {
      const fileName = `${item}`
        .replace(`.${FILE_TYPE_VCF}.${FILE_TYPE_VCF_EXTENSION}`, '')
        .replace(`.${FILE_TYPE_BAM}`, '');
      const filteredFiles = files.filter(c => c.file_name.includes(fileName));
      // rename BAM index file - to BAM file
      const renameIndexFiles = filteredFiles.map(file => {
        if (file.file_type === FILE_TYPE_BAI) {
          return {
            ...file,
            file_name: `${fileName}.${FILE_TYPE_BAM}`,
          };
        }
        return file;
      });
      formatedFiles.push(renameIndexFiles);
    });
    return formatedFiles;
  };

  const fileUrls = useJbrowseFileUrls(
    files,
    generateFiles.length > 0 && !loading && !error && !referenceError
  );
  const jbrowseFiles = useMemo(
    () => (fileUrls.data ? formatFiles(fileUrls.data, allFiles || []) : []),
    [fileUrls.data, allFiles]
  );
  const requiresReferenceResolution = (allFiles || []).some(
    fileName =>
      fileName.endsWith(`.${FILE_TYPE_BAM}`) ||
      fileName.endsWith(`.${FILE_TYPE_VCF}.${FILE_TYPE_VCF_EXTENSION}`)
  );
  const resolvedReference = referenceResolution?.resolvedReferences?.[0];
  const { error: urlError, refetch: refetchUrls } = fileUrls;

  useEffect(() => {
    if (!error && !urlError) return;
    const message = 'Unable to load JBrowse files.';
    toast.error(message, {
      id: message,
      duration: Infinity,
      action: {
        label: 'Retry',
        onClick: () => {
          toast.dismiss(message);
          void (error ? refetch() : refetchUrls()).catch(() => undefined);
        },
      },
    });
    return () => {
      toast.dismiss(message);
    };
  }, [error, urlError, refetch, refetchUrls]);

  if (error || urlError) {
    return (
      <Typography variant="h5" color="error" size="sm" role="alert">
        {`An error has occurred in loading component: ${error || urlError}`}
      </Typography>
    );
  }
  if (generateFiles.length === 0) return <ErrorPage />;
  if (loading) return <SkeletonLoader />;
  if (!Array.isArray(fileRows)) {
    return (
      <Typography variant="h5" color="error" size="sm" role="alert">
        Received wrong data
      </Typography>
    );
  }
  if (files.length === 0) return <ErrorPage />;
  if (missingStudyCode) {
    return (
      <Typography variant="h5" color="error" size="sm" role="alert">
        Unable to resolve a catalog reference for the selected files.
      </Typography>
    );
  }
  if (referenceResolution?.error) {
    return (
      <Typography variant="h5" color="error" size="sm" role="alert">
        {referenceResolution.error}
      </Typography>
    );
  }
  if (
    selectedStudyFormats.length > 0 &&
    (referenceLoading ||
      ((referenceData?.jbrowseReferences?.length ?? 0) > 0 &&
        (catalogLoading || !referenceCatalog) &&
        !catalogLoadError))
  ) {
    return <SkeletonLoader />;
  }
  if (requiresReferenceResolution && !resolvedReference) {
    return (
      <Typography variant="h5" color="error" size="sm">
        Unable to resolve a catalog reference for the selected files.
      </Typography>
    );
  }
  if (fileUrls.isPending) return <SkeletonLoader />;

  return (
    <>
      <JbrowseDetailView
        displayMode={params.diplayMode}
        jbrowseFiles={jbrowseFiles}
        options={jBrowseOptions}
        resolvedReference={resolvedReference}
      />
    </>
  );
};

export default JbrowseController;
