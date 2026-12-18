import { headerTheme } from '../../../../components/PaginatedTable/TableTheme';

const paginationTheme = {
  MuiTablePagination: {
    root: {
      display: 'block',
      background: '#fff',
      color: '#000',
      borderTop: `1px solid #09557B`,
      paddingRight: '32px',
      '&:last-child': { paddingRight: '32px' },
    },
    toolbar: { display: 'flex', minHeight: '60px' },
    caption: { fontFamily: 'Open Sans, sans-serif', fontSize: '14px' },
  },
};

export const comparativeTableTheme = {
  tblHeader: {
    ...headerTheme({}).tblHeader,
    MuiTableSortLabel: {
      root: {
        fontFamily: 'Raleway, sans-serif',
        fontWeight: 600,
        fontStyle: 'normal',
        fontSize: '15px',
        lineHeight: '24px',
        letterSpacing: 0,
        color: '#194563',
        '&:hover, &.Mui-active': { color: '#194563' },
      },
    },
    MuiTableCell: {
      ...headerTheme({}).tblHeader.MuiTableCell,
      head: {
        fontFamily: 'Raleway, sans-serif',
        fontWeight: 600,
        fontStyle: 'normal',
        fontSize: '15px',
        lineHeight: '24px',
        letterSpacing: 0,
        verticalAlign: 'middle',
        color: '#194563',
        '& span': { color: '#194563' },
      },
    },
    MuiTableRow: {
      head: {
        height: '40px',
        backgroundColor: '#C8DCE6',
        borderWidth: '2px 0px',
        borderStyle: 'solid',
        borderColor: '#09557B',
      },
    },
  },
  extendedView: {
    tblTopPgn: paginationTheme,
    MuiToolbar: {
      root: {
        '&.downloadAndColumnView': {
          display: 'flex',
          justifyContent: 'flex-end',
          minHeight: '50px',
          boxSizing: 'border-box',
          padding: '0 32px',
          borderTop: `1px solid #09557B`,
          borderBottom: `1px solid #09557B`,
          background: '#fff',
          '& button': { margin: 0, color: '#606060' },
        },
      },
    },
  },
  tblContainer: {
    MuiTableContainer: {
      root: {
        width: '100%',
        overflowX: 'auto',
        boxShadow: 'none',
        borderRadius: 0,
      },
    },
    MuiTable: { root: { borderTop: 'none', borderCollapse: 'collapse' } },
  },
  tblPgn: paginationTheme,
  tblBody: {
    MuiTableRow: {
      root: {
        height: '56px',
        backgroundColor: '#fff',
        '&:nth-of-type(even)': { backgroundColor: '#deedf4' },
      },
    },
    MuiTableCell: {
      root: {
        padding: '16px 16px',
        borderBottom: 'none',
        color: '#22104C',
        fontFamily: 'Open Sans, sans-serif',
        fontSize: '16px',
        fontWeight: 600,
        fontStyle: 'normal',
        lineHeight: '19px',
        letterSpacing: 0,
        verticalAlign: 'middle',
        '& p': {
          color: '#22104C',
          fontFamily: 'Open Sans, sans-serif',
          fontSize: '16px',
          fontStyle: 'normal',
          lineHeight: '19px',
          letterSpacing: 0,
          fontWeight: 600,
        },
      },
    },
  },
};
