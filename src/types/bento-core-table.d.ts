// Types for the @bento-core/table exports consumed by src/bento-core.
// The package currently ships JavaScript without declarations.
declare module '@bento-core/table' {
  export const cellTypes: {
    CUSTOM_ELEM: 'CUSTOM_ELEM';
    LINK: 'LINK';
    DISPLAY: 'DISPLAY';
    CHECKBOX: 'CHECKBOX';
    DELETE: 'DELETE';
    DEFAULT: 'DEFAULT';
    FORMAT_DATA: 'FORMAT_DATA';
  };

  export const headerTypes: {
    CUSTOM_ELEM: 'CUSTOM_ELEM';
    DELETE: 'DELETE';
    DEFAULT: 'DEFAULT';
  };

  export const dataFormatTypes: {
    FORMAT_BYTES: 'FORMAT_BYTES';
  };

  export function formatBytes(_bytes: number, _decimals?: number): string;
}
