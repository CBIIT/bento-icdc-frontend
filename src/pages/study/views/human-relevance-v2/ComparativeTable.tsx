import React from 'react';
import styled from '@emotion/styled';
import { TableContextProvider } from '../../../../bento-core';
import PaginatedTableView from '../../../../components/PaginatedTable/TableView';
import { mockComparativeStudies } from './mockComparativeData';
import ComparativeSummary from './ComparativeSummary';
import { comparativeTableConfig } from './comparativeTableConfig';
import { comparativeTableTheme } from './comparativeTableTheme';

const Frame = styled.div`
  margin: 32px 44px 0;
  border: 1px solid #496293;
  border-radius: 15px 15px 0 0;
  overflow: hidden;
  @media (max-width: 1200px) {
    margin-inline: 24px;
  }
`;

export default function ComparativeTable() {
  return (
    <Frame>
      <ComparativeSummary studies={mockComparativeStudies} />
      <TableContextProvider>
        <PaginatedTableView
          isServer={false}
          tblRows={mockComparativeStudies}
          config={comparativeTableConfig}
          customthemeConfig={comparativeTableTheme}
          tableLayOut={[{ container: 'paginatedTable', paginatedTable: true }]}
          totalRowCount={mockComparativeStudies.length}
        />
      </TableContextProvider>
    </Frame>
  );
}
