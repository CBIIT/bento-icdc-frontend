import React from 'react';
import styled from '@emotion/styled';
import { TableContextProvider } from '../../../../bento-core';
import PaginatedTableView from '../../../../components/PaginatedTable/TableView';
import type { ComparativeData } from './comparativeData';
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

export default function ComparativeTable({ data }: { data?: ComparativeData }) {
  if (!data) {
    return (
      <Frame>
        <p role="status" style={{ padding: 24 }}>
          Comparative data is not available for this study.
        </p>
      </Frame>
    );
  }

  return (
    <Frame>
      <ComparativeSummary totals={data.totals} />
      <TableContextProvider>
        <PaginatedTableView
          isServer={false}
          tblRows={data.studies}
          config={comparativeTableConfig}
          customthemeConfig={comparativeTableTheme}
          tableLayOut={[{ container: 'paginatedTable', paginatedTable: true }]}
          totalRowCount={data.studies.length}
        />
      </TableContextProvider>
    </Frame>
  );
}
