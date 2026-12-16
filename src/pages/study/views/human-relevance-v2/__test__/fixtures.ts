// Contract example from CBIIT/crdc-icdc-data-retriever#30, reduced to two rows.
// The deployed GraphQL API returns string counts; the PR example uses numbers.
export const c3dcMetadata = {
  cancer_type: 'Osteosarcoma',
  totals: {
    matching_study_count: '21',
    matching_participant_count: '2285',
    matching_sample_count: '3946',
    matching_file_count: '47272',
  },
  studies: [
    {
      study_id: 'phs000468',
      study_name: 'TARGET: Osteosarcoma (OS)',
      dbgap_accession: 'phs000468',
      total_participant_count: '282',
      matching_participant_count: '282',
      matching_sample_count: '226',
      matching_file_count: '0',
      matching_diagnoses: ['Osteosarcoma, NOS'],
    },
    {
      study_id: 'phs000469',
      study_name: 'TARGET: Cancer Model Systems',
      dbgap_accession: 'phs000469',
      total_participant_count: 95,
      matching_participant_count: 8,
      matching_sample_count: 8,
      matching_file_count: 0,
      matching_diagnoses: ['Chondroblastic osteosarcoma', 'Osteosarcoma, NOS'],
    },
  ],
};

export const c3dcLink = {
  repository: 'C3DC_Osteosarcoma',
  url: null,
  metadata: c3dcMetadata,
};
