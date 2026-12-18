/**
 * @jest-environment ./test/msw-environment.cjs
 * @jest-environment-options {"customExportConditions":["node","node-addons"]}
 */
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import {
  ApolloClient,
  ApolloProvider,
  InMemoryCache,
  NormalizedCacheObject,
} from '@apollo/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { graphql, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import StudyDetailView from '../../../studyDetailView';
import type { StudyQuery } from '../../../../../generated-types/graphql';
import { c3dcLink } from './fixtures';

jest.mock('@apollo/client', () =>
  jest.requireActual<Record<string, unknown>>('@apollo/client')
);
jest.mock('../../../../../bento-core', () =>
  jest.requireActual<Record<string, unknown>>('../../../../../bento-core')
);
jest.mock('@bento-core/paginated-table', () =>
  jest.requireActual<Record<string, unknown>>('@bento-core/paginated-table')
);
jest.mock('../../../../../utils/env', () => ({
  __esModule: true,
  default: { REACT_APP_BACKEND_API: 'http://localhost/graphql' },
}));
// Other study sections have their own tests; keep Human Relevance and its table real.
jest.mock('../../../studyDetailsThemeConfig', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
jest.mock('../../../../../components/Stats/StatsView', () => () => null);
jest.mock(
  '../../../../../components/Breadcrumb/BreadcrumbView',
  () => () => null
);
jest.mock('../../overview/Overview', () => () => null);
jest.mock('../../cohort/ArmsAndCohort', () => () => null);
jest.mock('../../StudyFiles', () => () => null);
jest.mock('../../Publication', () => () => null);
jest.mock('../../supporting-data/SupportingDataView', () => () => null);
jest.mock('../../clinical-data/ClinicalDataController', () => () => null);

const server = setupServer(
  graphql.query('getHumanRelevanceDataByNode', () =>
    HttpResponse.json({ data: { humanRelevanceNodeData: [] } })
  )
);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
let queryClient: QueryClient;
let apolloClient: ApolloClient<NormalizedCacheObject>;
beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  apolloClient = new ApolloClient({ cache: new InMemoryCache() });
});
afterEach(() => {
  server.resetHandlers();
  queryClient.clear();
  apolloClient.stop();
});

const data: StudyQuery = {
  study: [
    {
      clinical_study_designation: 'COTC021',
      clinical_study_name: 'Canine study',
      cases: [],
    },
  ],
  externalDataOverview: [
    {
      clinical_study_designation: 'OTHER-STUDY',
      CRDCLinks: [
        {
          ...c3dcLink,
          metadata: {
            ...c3dcLink.metadata,
            studies: [
              {
                ...c3dcLink.metadata.studies[0],
                study_name: 'Unrelated comparative study',
              },
            ],
          },
        },
      ],
    },
    { clinical_study_designation: 'COTC021', CRDCLinks: [c3dcLink] },
  ],
};

const page = (study: StudyQuery) => (
  <ApolloProvider client={apolloClient}>
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <StudyDetailView data={study} initTab="" />
      </MemoryRouter>
    </QueryClientProvider>
  </ApolloProvider>
);

it('shows one Human Relevance tab with C3DC data associated with this study', () => {
  render(page(data));
  expect(
    screen.getAllByRole('tab', { name: /^Human Relevance$/i })
  ).toHaveLength(1);
  expect(screen.queryByRole('tab', { name: /V2/i })).toBeNull();
  fireEvent.click(screen.getByRole('tab', { name: /^Human Relevance$/i }));
  const panel = screen.getByRole('region', { name: /Comparative data:/i });
  expect(within(panel).getByText('TARGET: Osteosarcoma (OS)')).toBeTruthy();
  expect(within(panel).getByText('2,285')).toBeTruthy();
  expect(within(panel).queryByText('Unrelated comparative study')).toBeNull();
  expect(within(panel).queryByText(/Example pediatric/)).toBeNull();
});

it('shows an unavailable message when an eligible study has no comparison data', () => {
  render(
    page({
      ...data,
      study: [
        {
          ...data.study[0],
          cases: [{ diagnoses: [{ disease_term: 'Osteosarcoma' }] }],
        },
      ],
      externalDataOverview: data.externalDataOverview?.slice(0, 1),
    })
  );
  fireEvent.click(screen.getByRole('tab', { name: /^Human Relevance$/i }));
  expect(screen.getByRole('status').textContent).toBe(
    'Comparative data is not available for this study.'
  );
  expect(screen.queryByText('Unrelated comparative study')).toBeNull();
});

it('keeps the existing Human Relevance view for a non-osteosarcoma study', async () => {
  server.use(
    graphql.query('getHumanRelevanceDataByNode', () =>
      HttpResponse.json({
        data: {
          humanRelevanceNodeData: [
            {
              human_relevance_record_id: 'lymphoma-relevance',
              relevant_human_cancer: ['Lymphoma'],
              human_relevance_statement:
                'This lymphoma study informs human research.',
              relevant_human_genes: ['MYC'],
            },
          ],
        },
      })
    )
  );
  render(page({ ...data, externalDataOverview: [] }));
  fireEvent.click(
    await screen.findByRole('tab', { name: /^Human Relevance$/i })
  );
  expect(
    screen.getAllByRole('tab', { name: /^Human Relevance$/i })
  ).toHaveLength(1);
  expect(
    screen.getByText('This lymphoma study informs human research.')
  ).toBeTruthy();
  expect(screen.getByText('MYC')).toBeTruthy();
  expect(
    screen.queryByRole('region', { name: /Comparative data:/i })
  ).toBeNull();
  expect(screen.queryByRole('tab', { name: /V2/i })).toBeNull();
});
