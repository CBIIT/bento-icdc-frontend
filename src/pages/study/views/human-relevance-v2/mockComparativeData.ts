import { COMPARATIVE_DIAGNOSIS } from './constants';
// Synthetic fixture for layout development; replace with the C3DC API adapter.
export const mockComparativeStudies = [
  {
    id: 'mock-1',
    name: 'Example pediatric osteosarcoma study',
    accession: 'Mock accession 001',
    totalParticipants: 300,
    diagnosis: COMPARATIVE_DIAGNOSIS,
    participants: 120,
    samples: 180,
    files: 360,
  },
  {
    id: 'mock-2',
    name: 'Example childhood cancer genomics study',
    accession: 'Mock accession 002',
    totalParticipants: 200,
    diagnosis: COMPARATIVE_DIAGNOSIS,
    participants: 40,
    samples: 60,
    files: 120,
  },
  {
    id: 'mock-3',
    name: 'Example pediatric cancer sequencing study',
    accession: 'Mock accession 003',
    totalParticipants: 150,
    diagnosis: COMPARATIVE_DIAGNOSIS,
    participants: 30,
    samples: 45,
    files: 90,
  },
];
