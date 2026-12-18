import { COMPARATIVE_DIAGNOSIS } from './constants';

export interface ComparativeStudy {
  id: string;
  name: string;
  accession: string;
  totalParticipants: number | null;
  diagnosis: string;
  participants: number | null;
  samples: number | null;
  files: number | null;
}

export interface ComparativeTotals {
  studies: number | null;
  participants: number | null;
  samples: number | null;
  files: number | null;
}

export interface ComparativeData {
  cancerType: string;
  studies: ComparativeStudy[];
  totals: ComparativeTotals;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const count = (value: unknown): number | null => {
  // The GraphQL JSON scalar currently serializes these counts as strings.
  const parsed =
    typeof value === 'string' && /^\d+$/.test(value.trim())
      ? Number(value)
      : value;
  return typeof parsed === 'number' &&
    Number.isSafeInteger(parsed) &&
    parsed >= 0
    ? parsed
    : null;
};

const text = (value: unknown): string =>
  typeof value === 'string' && value.trim() ? value : 'N/A';

// Contract: CBIIT/crdc-icdc-data-retriever#30. Metadata is a GraphQL JSON scalar.
export function getComparativeData(
  links: ReadonlyArray<{
    repository?: string | null;
    metadata?: unknown;
  } | null>
): ComparativeData | undefined {
  const metadata = links.find(
    link => link?.repository === 'C3DC_Osteosarcoma'
  )?.metadata;
  if (
    !isRecord(metadata) ||
    metadata.cancer_type !== COMPARATIVE_DIAGNOSIS ||
    !Array.isArray(metadata.studies)
  ) {
    return undefined;
  }

  const studies = metadata.studies.flatMap(
    (study: unknown): ComparativeStudy[] => {
      if (!isRecord(study)) return [];
      const id = study.study_id ?? study.dbgap_accession;
      if (typeof id !== 'string' || !id.trim()) return [];
      const diagnoses = Array.isArray(study.matching_diagnoses)
        ? study.matching_diagnoses.filter(
            (diagnosis: unknown): diagnosis is string =>
              typeof diagnosis === 'string' && Boolean(diagnosis.trim())
          )
        : [];

      return [
        {
          id,
          name: text(study.study_name),
          accession: text(study.dbgap_accession),
          totalParticipants: count(study.total_participant_count),
          diagnosis: diagnoses.join('; ') || 'N/A',
          participants: count(study.matching_participant_count),
          samples: count(study.matching_sample_count),
          files: count(study.matching_file_count),
        },
      ];
    }
  );
  const totals = isRecord(metadata.totals) ? metadata.totals : {};

  return {
    cancerType: metadata.cancer_type,
    studies,
    // C3DC-wide totals are supplied separately; do not sum per-study counts.
    totals: {
      studies: count(totals.matching_study_count),
      participants: count(totals.matching_participant_count),
      samples: count(totals.matching_sample_count),
      files: count(totals.matching_file_count),
    },
  };
}
