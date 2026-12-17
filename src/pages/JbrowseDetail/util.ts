import axios from 'axios';
import _ from 'lodash';
import {
  FileLocation,
  Index,
  Adapter,
  Track,
  Display,
  ViewTrack,
} from 'bento-jbrowse';
import {
  assemblyNames,
  UriLocation,
  BamAdapter,
  VariantAdapter,
  alignment,
  variant,
  chunkSizeLimit,
  chunkSizeLimit2,
  height,
  maxDisplayedBpPerPx,
  FILE_TYPE_BAM,
  FILE_TYPE_BAI,
  FILE_TYPE_VCF,
  FILE_TYPE_VCF_EXTENSION,
  FILE_TYPE_VCF_INDEX,
  MULTI_FILES_VIEW,
  JbrowserFiles,
  type defaultSession,
} from '../../bento/JBrowseData';
import env from '../../utils/env';

type AlignmentUris = { bamLocationUri: string; indexUri: string };
type VariantUris = { vcfGzLocationUri: string; indexUri: string };
type SessionTrack = Pick<Track, 'type' | 'trackId'> & { display?: string };
export type JbrowseFile = {
  file_name: string;
  file_type: string | undefined;
  file_location: string;
};

export const getFileServiceEndpoint = () => {
  const config: unknown = env;
  return config &&
    typeof config === 'object' &&
    'REACT_APP_FILE_SERVICE_API' in config &&
    typeof config.REACT_APP_FILE_SERVICE_API === 'string'
    ? config.REACT_APP_FILE_SERVICE_API
    : undefined;
};

export const getAdapter = ({ bamLocationUri, indexUri }: AlignmentUris) => {
  const bamFileLocation = new FileLocation(bamLocationUri, UriLocation);
  const index = new Index(new FileLocation(indexUri, UriLocation));
  return new Adapter(BamAdapter, bamFileLocation, index);
};

export const getVariant = ({ vcfGzLocationUri, indexUri }: VariantUris) => {
  const varFileLocation = new FileLocation(vcfGzLocationUri, UriLocation);
  const variantIndex = new Index(new FileLocation(indexUri, UriLocation));
  const adapter = {
    type: VariantAdapter,
    vcfGzLocation: varFileLocation,
    index: variantIndex,
  };
  return adapter;
};

export const getSessionDisplayValue = (display: string, trackId: string) =>
  new Display(display, height, maxDisplayedBpPerPx, `${trackId}-${display}`);

export const getDefaultSession = (
  tracks: readonly SessionTrack[] | null | undefined,
  session: typeof defaultSession
) => {
  const sessionCopy = _.cloneDeep(session);
  if (tracks && tracks.length > 0) {
    tracks.forEach(item => {
      let display;
      switch (item.type) {
        case alignment.type:
          display = getSessionDisplayValue(alignment.display, item.trackId);
          break;
        case variant.type:
          display = getSessionDisplayValue(variant.display, item.trackId);
          break;
        default:
          if (item.display === undefined) {
            throw new Error(
              `JBrowse track "${item.trackId}" has no display type.`
            );
          }
          display = getSessionDisplayValue(item.display, item.trackId);
          break;
      }
      const viewTrack = new ViewTrack(item.type, item.trackId, [
        { ...display },
      ]);
      sessionCopy.view.tracks.push({ ...viewTrack });
    });
  }
  return sessionCopy;
};

export const createAlignmentTrack = (
  alignmentUris: AlignmentUris,
  alignmentView = alignment,
  displayMode?: string,
  trackAssemblyNames = assemblyNames
) => {
  const aligmentAdapter = getAdapter(alignmentUris);
  const { trackId, trackName, type } = alignmentView;
  aligmentAdapter.chunkSizeLimit =
    displayMode === MULTI_FILES_VIEW ? chunkSizeLimit2 : chunkSizeLimit;
  const alignmentOpts = new Track(
    trackId,
    trackName,
    trackAssemblyNames,
    type,
    aligmentAdapter
  );
  return alignmentOpts;
};

export const createVarientTrack = (
  variantUris: VariantUris,
  variantView = variant,
  trackAssemblyNames = assemblyNames
) => {
  const variantAdapter = getVariant(variantUris);
  const { trackId, trackName, type } = variantView;
  const variantOpts = new Track(
    trackId,
    trackName,
    trackAssemblyNames,
    type,
    variantAdapter
  );
  return variantOpts;
};

export const getTracks = ({
  alignmentUris,
  variantUris,
  additionalTracks,
}: {
  alignmentUris?: (AlignmentUris & { file_name?: string }) | null;
  variantUris?: (VariantUris & { file_name?: string }) | null;
  additionalTracks: readonly Track[];
}) => {
  const allTracks: Track[] = [];
  if (alignmentUris && alignmentUris.file_name) {
    const alignmentOpts = createAlignmentTrack(alignmentUris);
    allTracks.push(alignmentOpts);
  }

  if (variantUris && variantUris.file_name) {
    const variantOpts = createVarientTrack(variantUris);
    allTracks.push(variantOpts);
  }
  allTracks.push(...additionalTracks);
  return allTracks;
};

export const getAllFilesUri = async (
  file: { file_uuid: string; file_name: string },
  {
    signal,
    endpoint = getFileServiceEndpoint(),
  }: { signal?: AbortSignal; endpoint?: string } = {}
): Promise<JbrowseFile> => {
  if (!endpoint) {
    throw new Error('REACT_APP_FILE_SERVICE_API is not configured.');
  }
  const resp = await axios.get<string>(`${endpoint}${file.file_uuid}`, {
    signal,
    headers: {
      'Content-Type': 'application/pdf',
    },
  });
  return {
    file_location: resp.data,
    file_type: `${file.file_name}`.split('.').pop(),
    file_name: file.file_name,
  };
};

export const setAlignmentUrl = (bamFiles: readonly JbrowseFile[]) => {
  const alignmentUris: Partial<AlignmentUris & { file_name: string }> = {};
  bamFiles.forEach(file => {
    alignmentUris.file_name = file.file_name;
    if (file.file_type === FILE_TYPE_BAM) {
      alignmentUris.bamLocationUri = file.file_location;
    }
    if (file.file_type === FILE_TYPE_BAI) {
      alignmentUris.indexUri = file.file_location;
    }
  });
  const { file_name, bamLocationUri, indexUri } = alignmentUris;
  if (bamLocationUri === undefined || indexUri === undefined) {
    return null;
  }
  return { file_name, bamLocationUri, indexUri };
};

export const setVarientUrl = (vcfFiles: readonly JbrowseFile[]) => {
  const variantUris: Partial<VariantUris & { file_name: string }> = {};
  vcfFiles.forEach(file => {
    variantUris.file_name = file.file_name;
    if (file.file_type === FILE_TYPE_VCF_EXTENSION) {
      variantUris.vcfGzLocationUri = file.file_location;
    }
    if (file.file_type === FILE_TYPE_VCF_INDEX) {
      variantUris.indexUri = file.file_location;
    }
  });
  const { file_name, vcfGzLocationUri, indexUri } = variantUris;
  if (vcfGzLocationUri === undefined || indexUri === undefined) {
    return null;
  }
  return { file_name, vcfGzLocationUri, indexUri };
};

const filterJbrowseFile = (selectedFiles: readonly string[]) => {
  const files: string[] = [];
  selectedFiles.forEach(item => {
    JbrowserFiles.forEach(type => {
      if (item.includes(type)) {
        files.push(item);
      }
    });
  });
  return files;
};

export const setSelectedFiles = (selectedFiles?: readonly string[] | null) => {
  const files = new Set<string>();
  if (selectedFiles && selectedFiles.length > 0) {
    const convertFilesName: string[] = [];
    const validJbrowseFiles = filterJbrowseFile(selectedFiles);
    validJbrowseFiles.forEach(file => {
      const fileType = file
        .replace(`.${FILE_TYPE_BAI}`, '')
        .replace(`.${FILE_TYPE_VCF_INDEX}`, '');
      if (
        fileType.includes(FILE_TYPE_BAM) ||
        fileType.includes(FILE_TYPE_VCF)
      ) {
        convertFilesName.push(fileType);
      } else if (file.includes(FILE_TYPE_VCF_INDEX)) {
        convertFilesName.push(file.replace(FILE_TYPE_VCF_INDEX, FILE_TYPE_VCF));
      } else {
        convertFilesName.push(file.replace(FILE_TYPE_BAI, FILE_TYPE_BAM));
      }
    });
    convertFilesName.forEach(name => files.add(name));
  }
  return [...files];
};
