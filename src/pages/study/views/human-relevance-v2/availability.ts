import { COMPARATIVE_DIAGNOSIS } from './constants';

export const isOsteosarcomaStudy = (cancerTypes: readonly string[]): boolean =>
  cancerTypes.some(
    type => type.trim().toLowerCase() === COMPARATIVE_DIAGNOSIS.toLowerCase()
  );
