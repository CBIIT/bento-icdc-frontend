import React from 'react';
import { cellTypes, headerTypes } from '../../../../bento-core';
import { CountHeader, TwoLineHeader } from './ComparativeTableHeaders';

export const comparativeTableConfig = {
  name: 'comparativeStudies',
  title: 'Comparative studies',
  dataKey: 'id',
  defaultSortField: 'name',
  defaultSortDirection: 'asc',
  extendedViewConfig: {
    download: {
      customDownload: false,
      downloadFileName: 'ICDC_Comparative_Studies',
      downloadCsv: 'Download Table Contents As CSV',
    },
    manageViewColumns: { title: 'View Columns' },
    pagination: true,
  },
  columns: [
    { cellType: cellTypes.CHECKBOX, role: cellTypes.CHECKBOX, display: true },
    ...[
      ['name', 'Study Name'],
      ['accession', 'dbGaP accession'],
      ['totalParticipants', 'Total Number of Study Participants'],
      ['diagnosis', 'Unique Diagnoses'],
    ].map(([dataField, header]) => ({
      dataField,
      header,
      columnDefaultValues: { null: 'N/A' },
      display: true,
      sort: 'asc',
      tooltipText: 'sort',
      ...(dataField === 'totalParticipants'
        ? {
            headerType: headerTypes.CUSTOM_ELEM,
            customColHeaderRender: () => (
              <TwoLineHeader>
                Total Number of
                <br />
                Study Participants
              </TwoLineHeader>
            ),
          }
        : {}),
    })),
    ...['Participants', 'Samples', 'Files'].map(label => ({
      dataField: label.toLowerCase(),
      columnDefaultValues: { null: 'N/A' },
      header: `Number of ${label}`,
      headerType: headerTypes.CUSTOM_ELEM,
      customColHeaderRender: () => <CountHeader label={label} />,
      display: true,
      sort: 'asc',
    })),
  ],
  tableMsg: { noMatch: 'No comparative studies available.' },
};
