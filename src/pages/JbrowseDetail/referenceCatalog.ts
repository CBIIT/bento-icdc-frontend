import axios from 'axios';
import yaml from 'js-yaml';
import { toast } from 'sonner';
import env from '../../utils/env';

export const INVALID_MANIFEST_MESSAGE =
  'The catalog manifest is missing its release or URL.';
export const REFERENCE_CATALOG_ERROR_TOAST_ID =
  'jbrowse-reference-catalog-error';

export const showInvalidManifestToast = (onRetry: () => void) => {
  toast.error(INVALID_MANIFEST_MESSAGE, {
    id: REFERENCE_CATALOG_ERROR_TOAST_ID,
    duration: Infinity,
    action: { label: 'Retry', onClick: onRetry },
  });
};

type StudyFormat = { studyCode: string; fileFormat: string };
export type ReferenceRow = {
  study_code: string;
  file_format: string;
  mapping_status: string;
  reference_id?: string | null;
  reference_assembly?: string | null;
  reference_distribution?: string | null;
  initial_region?: string | null;
};
type CatalogReference = {
  id: string;
  assembly?: { name?: string };
  distribution?: { id?: string };
  initial_region?: string;
  annotation_tracks?: string[];
  jbrowse?: {
    name?: string;
    sequence?: {
      trackId?: string;
      adapter?: {
        twoBitLocation?: { uri?: string };
        chromSizesLocation?: { uri?: string };
      };
    };
    refNameAliases?: { adapter?: { location?: { uri?: string } } };
  };
};
type ResolvedCatalogReference = CatalogReference & {
  jbrowse: { name: string; sequence: { trackId: string } };
};
export type ResolvedReference = {
  reference: ReferenceRow;
  catalogReference: ResolvedCatalogReference;
};
type Catalog = {
  references: CatalogReference[];
  unresolved_references?: {
    affected_studies?: string[];
    base_reference?: string;
  }[];
};

let referenceCatalogRequest:
  | Promise<{ manifest: Record<string, unknown>; catalog: Catalog }>
  | undefined;

const isYamlObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const parseYamlDocument = (contents: string, name: string) => {
  const document = yaml.load(contents);
  if (!isYamlObject(document)) {
    throw new Error(`The ${name} YAML must contain an object.`);
  }
  return document;
};

const validInitialRegion = (value?: string | null) => {
  if (typeof value !== 'string') return null;
  const region = value.trim();
  const match = /^([^:]+):([\d,]+)\.\.([\d,]+)$/.exec(region);
  if (!match) return null;
  const start = Number(match[2].replace(/,/g, ''));
  const end = Number(match[3].replace(/,/g, ''));
  return Number.isSafeInteger(start) &&
    Number.isSafeInteger(end) &&
    start >= 1 &&
    end >= start
    ? region
    : null;
};

const hasJbrowseAssembly = (
  catalogReference: CatalogReference
): catalogReference is ResolvedCatalogReference => {
  const jbrowse = catalogReference.jbrowse;
  const sequenceAdapter = jbrowse?.sequence?.adapter;
  const aliasLocation = jbrowse?.refNameAliases?.adapter?.location;
  return (
    typeof jbrowse?.name === 'string' &&
    !!jbrowse.name.trim() &&
    typeof jbrowse.sequence?.trackId === 'string' &&
    !!jbrowse.sequence.trackId.trim() &&
    typeof sequenceAdapter?.twoBitLocation?.uri === 'string' &&
    !!sequenceAdapter.twoBitLocation.uri.trim() &&
    typeof sequenceAdapter?.chromSizesLocation?.uri === 'string' &&
    !!sequenceAdapter.chromSizesLocation.uri.trim() &&
    typeof aliasLocation?.uri === 'string' &&
    !!aliasLocation.uri.trim()
  );
};

export const resolveSelectedReferences = (
  selectedStudyFormats: StudyFormat[],
  referenceRows: ReferenceRow[],
  catalog: Catalog
) => {
  const resolvedReferences: ResolvedReference[] = [];
  for (const { studyCode, fileFormat } of selectedStudyFormats) {
    const matches = referenceRows.filter(
      row => row?.study_code === studyCode && row?.file_format === fileFormat
    );
    if (matches.length !== 1) {
      return {
        error: `Expected one JBrowse reference mapping for ${studyCode} (${fileFormat}), found ${matches.length}.`,
      };
    }

    let reference = matches[0];
    let catalogReference: CatalogReference | undefined;
    if (reference.mapping_status === 'matched') {
      if (!validInitialRegion(reference.initial_region)) {
        return {
          error: `The JBrowse reference mapping for ${studyCode} (${fileFormat}) has no valid initial region.`,
        };
      }
      catalogReference = catalog.references.find(
        entry =>
          entry?.id === reference.reference_id &&
          entry?.distribution?.id === reference.reference_distribution
      );
      if (!catalogReference) {
        return {
          error: `The catalog has no exact match for reference "${reference.reference_id}" and distribution "${reference.reference_distribution}".`,
        };
      }
    } else if (reference.mapping_status === 'unmatched') {
      const fallbacks = catalog.unresolved_references?.filter(
        entry =>
          Array.isArray(entry?.affected_studies) &&
          entry.affected_studies.includes(studyCode)
      );
      if (fallbacks?.length !== 1) {
        return {
          error: `Expected one catalog fallback for ${studyCode} (${fileFormat}), found ${fallbacks?.length ?? 0}.`,
        };
      }
      const base = fallbacks[0].base_reference;
      catalogReference = base
        ? catalog.references.find(entry => entry?.id === base)
        : undefined;
      if (!catalogReference?.distribution?.id?.trim()) {
        return {
          error: `The catalog fallback for ${studyCode} (${fileFormat}) has no base reference with a distribution.`,
        };
      }
      reference = {
        ...reference,
        reference_id: catalogReference.id,
        reference_assembly: catalogReference.assembly?.name,
        reference_distribution: catalogReference.distribution.id,
        initial_region:
          validInitialRegion(reference.initial_region) ??
          validInitialRegion(catalogReference.initial_region),
      };
    } else {
      return {
        error: `The JBrowse reference mapping for ${studyCode} (${fileFormat}) is not matched.`,
      };
    }
    if (!hasJbrowseAssembly(catalogReference)) {
      return {
        error: `The catalog entry for "${reference.reference_id}" is missing JBrowse assembly or sequence asset configuration.`,
      };
    }

    resolvedReferences.push({ reference, catalogReference });
  }

  const referencePairs = new Set(
    resolvedReferences.map(({ reference }) =>
      JSON.stringify([reference.reference_id, reference.reference_distribution])
    )
  );
  if (referencePairs.size > 1) {
    return {
      error:
        'Selected files use different reference distributions. Please open files with one reference distribution at a time.',
    };
  }

  return { resolvedReferences, error: null };
};

export const loadReferenceCatalog = () => {
  if (!referenceCatalogRequest) {
    referenceCatalogRequest = (async () => {
      const manifestUrl = env.REACT_APP_REFERENCE_CATALOG_MANIFEST_URL?.trim();
      if (!manifestUrl) {
        throw new Error(
          'REACT_APP_REFERENCE_CATALOG_MANIFEST_URL is not configured.'
        );
      }
      const { data: manifestContents } = await axios.get(manifestUrl);
      const manifest = parseYamlDocument(manifestContents, 'catalog manifest');
      if (
        typeof manifest.catalog_release !== 'string' ||
        !manifest.catalog_release.trim() ||
        typeof manifest.catalog_url !== 'string' ||
        !manifest.catalog_url.trim()
      ) {
        throw new Error(INVALID_MANIFEST_MESSAGE);
      }

      const { data: catalogContents } = await axios.get(manifest.catalog_url);
      const catalog = parseYamlDocument(catalogContents, 'reference catalog');
      if (
        catalog.catalog_release !== manifest.catalog_release ||
        !Array.isArray(catalog.references) ||
        (catalog.unresolved_references !== undefined &&
          !Array.isArray(catalog.unresolved_references))
      ) {
        throw new Error(
          'The reference catalog release does not match its manifest or its reference lists are invalid.'
        );
      }

      return {
        manifest,
        catalog: {
          ...catalog,
          references: catalog.references,
          unresolved_references: catalog.unresolved_references,
        },
      };
    })().catch(error => {
      referenceCatalogRequest = undefined;
      throw error;
    });
  }

  return referenceCatalogRequest;
};
