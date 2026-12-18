/**
 * @jest-environment ./test/msw-environment.cjs
 * @jest-environment-options {"customExportConditions":["node","node-addons"]}
 */
import React from 'react';
import {
  fireEvent,
  render as renderComponent,
  screen,
  within,
} from '@testing-library/react';
import {
  ApolloClient,
  ApolloProvider,
  InMemoryCache,
  NormalizedCacheObject,
} from '@apollo/client';
import ComparativeTable from '../ComparativeTable';
import { getComparativeData } from '../comparativeData';
import { c3dcLink, c3dcMetadata } from './fixtures';

jest.mock('../../../../../bento-core', () =>
  jest.requireActual<Record<string, unknown>>('../../../../../bento-core')
);
jest.mock('@bento-core/paginated-table', () =>
  jest.requireActual<Record<string, unknown>>('@bento-core/paginated-table')
);
jest.mock('@apollo/client', () =>
  jest.requireActual<Record<string, unknown>>('@apollo/client')
);

let client: ApolloClient<NormalizedCacheObject>;
beforeEach(() => {
  client = new ApolloClient({ cache: new InMemoryCache() });
});
afterEach(() => client.stop());
const render = (element: React.ReactElement) =>
  renderComponent(element, {
    wrapper: ({ children }: { children?: React.ReactNode }) => (
      <ApolloProvider client={client}>{children}</ApolloProvider>
    ),
  });

const countFor = (label: string) =>
  screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent;

it('renders backend study rows, supplied totals, and real table sorting', () => {
  render(<ComparativeTable data={getComparativeData([c3dcLink])} />);
  expect(countFor('Studies')).toBe('21');
  expect(countFor('Participants')).toBe('2,285');
  expect(countFor('Samples')).toBe('3,946');
  expect(countFor('Files')).toBe('47,272');
  const modelRow = screen
    .getByText('TARGET: Cancer Model Systems')
    .closest('tr')!;
  expect(within(modelRow).getByText('phs000469')).toBeTruthy();
  expect(within(modelRow).getByText('95')).toBeTruthy();
  expect(within(modelRow).getAllByText('8')).toHaveLength(2);
  expect(within(modelRow).getByText('0')).toBeTruthy();
  expect(
    within(modelRow).getByText('Chondroblastic osteosarcoma; Osteosarcoma, NOS')
  ).toBeTruthy();
  const firstRow = () => screen.getAllByRole('row')[1].textContent;
  expect(firstRow()).toContain('TARGET: Cancer Model Systems');
  fireEvent.click(screen.getByText('Study Name'));
  expect(firstRow()).toContain('TARGET: Osteosarcoma (OS)');
  expect(screen.queryByText(/Example pediatric/)).toBeNull();
});

it('distinguishes unavailable counts from real zero counts', () => {
  const data = getComparativeData([
    {
      ...c3dcLink,
      metadata: {
        ...c3dcMetadata,
        totals: { ...c3dcMetadata.totals, matching_file_count: null },
        studies: [
          {
            ...c3dcMetadata.studies[0],
            matching_participant_count: null,
            matching_sample_count: null,
          },
        ],
      },
    },
  ]);
  render(<ComparativeTable data={data} />);
  const row = screen.getByText('TARGET: Osteosarcoma (OS)').closest('tr')!;
  expect(within(row).getAllByText('N/A')).toHaveLength(2);
  expect(within(row).getByText('0')).toBeTruthy();
  expect(countFor('Files')).toBe('N/A');
});

it.each([null, {}, { cancer_type: 'Osteosarcoma', studies: null }])(
  'shows an unavailable message instead of mock rows for invalid metadata (%j)',
  metadata => {
    render(
      <ComparativeTable
        data={getComparativeData([{ ...c3dcLink, metadata }])}
      />
    );
    expect(screen.getByRole('status').textContent).toBe(
      'Comparative data is not available for this study.'
    );
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText('Participants')).toBeNull();
  }
);

it('clears old rows when comparison data disappears', () => {
  const { rerender } = render(
    <ComparativeTable data={getComparativeData([c3dcLink])} />
  );
  rerender(<ComparativeTable data={getComparativeData([])} />);
  expect(screen.queryByText('TARGET: Osteosarcoma (OS)')).toBeNull();
  expect(screen.getByRole('status')).toBeTruthy();
});

it('shows an empty table and genuine zero totals when no studies match', () => {
  render(
    <ComparativeTable
      data={getComparativeData([
        {
          ...c3dcLink,
          metadata: {
            ...c3dcMetadata,
            studies: [],
            totals: {
              matching_study_count: 0,
              matching_participant_count: 0,
              matching_sample_count: 0,
              matching_file_count: 0,
            },
          },
        },
      ])}
    />
  );
  expect(screen.getByText('No comparative studies available.')).toBeTruthy();
  for (const label of ['Studies', 'Participants', 'Samples', 'Files']) {
    expect(countFor(label)).toBe('0');
  }
});

it('downloads the displayed study data as CSV without mock labels', async () => {
  const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
    URL,
    'createObjectURL'
  );
  let downloadedBlob: Blob | undefined;
  let downloadName = '';
  URL.createObjectURL = jest.fn((value: Blob | MediaSource) => {
    downloadedBlob = value as Blob;
    return 'blob:comparative-studies';
  });
  const captureDownload = (event: MouseEvent) => {
    if (event.target instanceof HTMLAnchorElement && event.target.download) {
      event.preventDefault();
      downloadName = event.target.download;
    }
  };
  document.addEventListener('click', captureDownload);
  try {
    render(<ComparativeTable data={getComparativeData([c3dcLink])} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Download Table Contents As CSV' })
    );
    expect(downloadName).toMatch(/^ICDC_Comparative_Studies .*\.csv$/);
    expect(downloadName).not.toContain('Mock');
    const csv = await downloadedBlob!.text();
    expect(csv).toContain('TARGET: Osteosarcoma (OS)');
    expect(csv).toContain('phs000469');
    expect(csv).toContain('"95"');
    expect(csv).toContain('"8"');
    expect(csv).not.toContain('Example pediatric');
  } finally {
    document.removeEventListener('click', captureDownload);
    if (originalCreateObjectURL)
      Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL);
    else Reflect.deleteProperty(URL, 'createObjectURL');
  }
});
