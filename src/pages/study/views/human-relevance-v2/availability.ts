import { COMPARATIVE_DIAGNOSIS } from './constants';

// Keep this preview off QA, staging, and production hosts. Local production
// builds remain previewable. Do not infer the tier from the backend URL.
const PREVIEW_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '[::1]',
  'caninecommons-dev.cancer.gov',
]);

export const isHumanRelevanceV2Available = (
  hostname: string,
  cancerTypes: readonly string[]
): boolean =>
  PREVIEW_HOSTS.has(hostname.toLowerCase()) &&
  cancerTypes.some(
    type => type.trim().toLowerCase() === COMPARATIVE_DIAGNOSIS.toLowerCase()
  );
