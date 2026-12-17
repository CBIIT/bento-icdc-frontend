/**
 * @jest-environment ./test/msw-environment.cjs
 * @jest-environment-options {"customExportConditions":["node","node-addons"]}
 */
import React from 'react';
import {
  ApolloClient,
  ApolloProvider,
  HttpLink,
  InMemoryCache,
} from '@apollo/client';
import { createTheme, ThemeProvider } from '@material-ui/core/styles';
import {
  configureStore,
  createAction,
  type UnknownAction,
} from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  wait,
} from '@testing-library/react';
import { graphql, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { Provider } from 'react-redux';
import { MemoryRouter, Route } from 'react-router-dom';
import { toast, Toaster } from 'sonner';
import type { JBrowseComponent } from 'bento-jbrowse';
import { jBrowseOptions, variantLocation } from '../../../bento/JBrowseData';
import type { JbrowseFile } from '../util';
import JbrowseController from '../JbrowseController';
import JbrowseDetailView from '../JbrowseDetailView';
import * as referenceCatalog from '../referenceCatalog';
import type { ReferenceRow, ResolvedReference } from '../referenceCatalog';

jest.mock('@apollo/client', () =>
  jest.requireActual<typeof import('@apollo/client')>('@apollo/client')
);

jest.mock('../../../utils/env', () => ({
  __esModule: true,
  default: {
    REACT_APP_FILE_SERVICE_API: 'http://localhost/files/',
    REACT_APP_REFERENCE_CATALOG_MANIFEST_URL:
      'http://localhost/catalog/current.yml',
  },
}));

// Use the real track and session models with a DOM rendering boundary.
jest.mock('bento-jbrowse', () => ({
  ...jest.requireActual<typeof import('bento-jbrowse')>(
    'bento-jbrowse/lib/components/JBrowseComponent/JBrowseProperties'
  ),
  JBrowseComponent: ({
    tracks,
    location,
    defaultSession,
  }: React.ComponentProps<typeof JBrowseComponent>) => (
    <section
      aria-label="Genome viewer"
      data-location={location}
      data-reference-track={defaultSession?.view.tracks[0]?.configuration}
    >
      {tracks.map(track => (
        <p key={track.trackId} data-track-id={track.trackId}>
          {track.name}
        </p>
      ))}
    </section>
  ),
}));

const graphqlEndpoint = 'http://localhost/graphql';
const fileServiceEndpoint = 'http://localhost/files/';
const referenceCatalogManifestUrl = 'http://localhost/catalog/current.yml';
const referenceCatalogUrl = 'http://localhost/catalog/references-v1.0.0.yml';
const metadata = graphql.link(graphqlEndpoint);
const viewerLabel = 'Genome viewer';
const storageKey = 'jbrowseFiles';
const notFoundPage = /page not found/i;
const inlineError = /an error has occurred in loading component/i;
const metadataErrorMessage = 'Metadata unavailable';

const { default: env } = jest.requireMock<{
  default: { REACT_APP_FILE_SERVICE_API?: string };
}>('../../../utils/env');
type FileMetadata = {
  file_uuid: string;
  file_name: string;
  study_code?: string | null;
};
type ReferenceVariables = { study_code: string[]; file_format: string[] };
type ReferenceResponse = { jbrowseReferences: ReferenceRow[] };
type FileSelection = string[] | undefined;

const bamReference: ReferenceRow = {
  study_code: 'GLIOMA01',
  file_format: 'BAM',
  reference_id: 'CanFam3.1',
  reference_assembly: 'CanFam3.1',
  reference_distribution: 'CanFam3.1_ucsc_canFam3',
  mapping_status: 'matched',
  initial_region: '1:133..278',
};
const catalogManifest = `catalog_release: v1.0.0\ncatalog_url: ${referenceCatalogUrl}\n`;
const catalogContents = `catalog_version: 1
catalog_release: v1.0.0
default_reference: CanFam3.1
references:
  - id: ROS_Cfam_1.0
    distribution:
      id: ROS_Cfam_1.0_ucsc_refseq
      assets:
        two_bit_url: &ros_sequence https://example.test/ros.2bit
        chrom_sizes_url: &ros_sizes https://example.test/ros.sizes
        chrom_aliases_url: &ros_aliases https://example.test/ros.aliases
    jbrowse:
      name: ROS_Cfam_1.0
      sequence:
        trackId: reference_id_ROS_Cfam_1.0
        adapter:
          twoBitLocation:
            uri: *ros_sequence
          chromSizesLocation:
            uri: *ros_sizes
      refNameAliases:
        adapter:
          location:
            uri: *ros_aliases
  - id: CanFam3.1
    distribution:
      id: CanFam3.1_ucsc_canFam3
    jbrowse:
      name: CanFam3.1
      sequence:
        trackId: reference_id_CanFam3.1
        adapter:
          twoBitLocation:
            uri: https://example.test/canfam3.1.2bit
          chromSizesLocation:
            uri: https://example.test/canfam3.1.sizes
      refNameAliases:
        adapter:
          location:
            uri: https://example.test/canfam3.1.aliases
`;

const files: FileMetadata[] = [
  { file_uuid: 'first-bam', file_name: 'first.bam', study_code: 'GLIOMA01' },
  { file_uuid: 'first-index', file_name: 'first.bam.bai' },
  { file_uuid: 'second-bam', file_name: 'second.bam', study_code: 'GLIOMA01' },
  { file_uuid: 'second-index', file_name: 'second.bai' },
  { file_uuid: 'variant', file_name: 'sample.vcf.gz', study_code: 'GLIOMA01' },
  { file_uuid: 'variant-index', file_name: 'sample.vcf.gz.tbi' },
];

function metadataHandler(availableFiles = files) {
  return metadata.query<
    { fileIdsFromFileName: FileMetadata[] },
    { file_name: string[] }
  >('getFileIdByName', ({ variables }) =>
    HttpResponse.json({
      data: {
        fileIdsFromFileName: availableFiles.filter(file =>
          variables.file_name.includes(file.file_name)
        ),
      },
    })
  );
}

function fileUrlResponse(id: string) {
  return HttpResponse.text(`https://files.example.test/${id}`);
}

const manifestRequest = jest.fn(() => HttpResponse.text(catalogManifest));
const catalogRequest = jest.fn(() => HttpResponse.text(catalogContents));

const server = setupServer(
  metadataHandler(),
  metadata.query<ReferenceResponse, ReferenceVariables>(
    'getJBrowseReferences',
    ({ variables }) =>
      HttpResponse.json({
        data: {
          jbrowseReferences: [
            bamReference,
            { ...bamReference, file_format: 'VCF' },
          ].filter(
            row =>
              variables.study_code.includes(row.study_code) &&
              variables.file_format.includes(row.file_format)
          ),
        },
      })
  ),
  http.get(referenceCatalogManifestUrl, manifestRequest),
  http.get(referenceCatalogUrl, catalogRequest),
  http.get<{ id: string }>(`${fileServiceEndpoint}:id`, ({ params }) =>
    fileUrlResponse(params.id)
  )
);
const theme = createTheme();
const selectFilesAction = createAction<FileSelection>(
  'test/selectJbrowseFiles'
);
const clientDisposers: (() => void)[] = [];

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  try {
    cleanup();
  } finally {
    for (const dispose of clientDisposers.splice(0)) {
      dispose();
    }
    server.resetHandlers();
    toast.dismiss();
  }
});
afterAll(() => server.close());

function selectionState(filesName: FileSelection) {
  return { jbrowseView: { jbrowseFiles: { filesName } } };
}

function ReopenableViewer({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(true);

  return (
    <>
      <button type="button" onClick={() => setOpen(value => !value)}>
        {open ? 'Close viewer' : 'Open viewer'}
      </button>
      {open && children}
    </>
  );
}

function renderController(
  selectedFiles: FileSelection,
  { allowReopen = false } = {}
) {
  const initialState =
    selectedFiles === undefined ? {} : selectionState(selectedFiles);
  const store = configureStore({
    reducer(
      state: Partial<ReturnType<typeof selectionState>> = initialState,
      action: UnknownAction
    ) {
      return selectFilesAction.match(action)
        ? selectionState(action.payload)
        : state;
    },
  });
  const apolloClient = new ApolloClient({
    cache: new InMemoryCache(),
    link: new HttpLink({ uri: graphqlEndpoint, fetch: globalThis.fetch }),
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  clientDisposers.push(() => {
    queryClient.clear();
    apolloClient.stop();
  });

  const controller = (
    <Route path="/jBrowse/:diplayMode" component={JbrowseController} />
  );

  render(
    <Provider store={store}>
      <ApolloProvider client={apolloClient}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider theme={theme}>
            <MemoryRouter initialEntries={['/jBrowse/multiFilesView']}>
              <Toaster />
              {allowReopen ? (
                <ReopenableViewer>{controller}</ReopenableViewer>
              ) : (
                controller
              )}
            </MemoryRouter>
          </ThemeProvider>
        </QueryClientProvider>
      </ApolloProvider>
    </Provider>
  );

  return (filenames: FileSelection) => {
    act(() => {
      store.dispatch(selectFilesAction(filenames));
    });
  };
}

async function waitForUpdate(assertion: () => void) {
  await act(async () => {
    await new Promise<void>(resolve => setTimeout(resolve, 10));
  });
  await wait(assertion);
}

function waitForTrack(filename: string) {
  return waitForUpdate(() => expect(screen.getByText(filename)).toBeTruthy());
}

function retryButton() {
  return screen.getByText('Retry', { selector: 'button' });
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>(done => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('file selection and metadata', () => {
  test('looks up references for the selected BAM studies, not index files', async () => {
    const references = [
      bamReference,
      {
        study_code: 'ORGANOIDS01',
        file_format: 'BAM',
        reference_id: 'ROS_Cfam_1.0',
        reference_assembly: 'ROS_Cfam_1.0',
        reference_distribution: 'ROS_Cfam_1.0_ucsc_refseq',
        mapping_status: 'matched',
        initial_region: '1:1..147',
      },
    ];
    const lookup = jest.fn(
      ({ variables: _variables }: { variables: ReferenceVariables }) =>
        HttpResponse.json<{ data: ReferenceResponse }>({
          data: { jbrowseReferences: references },
        })
    );
    server.use(
      metadataHandler(
        files
          .map(file => ({
            ...file,
            study_code: file.file_name.endsWith('.bam') ? 'GLIOMA01' : 'OTHER',
          }))
          .concat({
            file_uuid: 'third-bam',
            file_name: 'third.bam',
            study_code: 'ORGANOIDS01',
          })
      ),
      metadata.query<ReferenceResponse, ReferenceVariables>(
        'getJBrowseReferences',
        lookup
      )
    );

    renderController(['first.bam', 'second.bam', 'third.bam']);

    await waitForUpdate(() =>
      expect(
        screen.getByText(
          'Selected files use different reference distributions. Please open files with one reference distribution at a time.'
        )
      ).toBeTruthy()
    );
    expect(lookup).toHaveBeenCalledTimes(1);
    expect(manifestRequest).toHaveBeenCalledTimes(1);
    expect(catalogRequest).toHaveBeenCalledTimes(1);
    expect(lookup.mock.calls[0][0].variables).toEqual({
      study_code: ['GLIOMA01', 'ORGANOIDS01'],
      file_format: ['BAM'],
    });
  });

  test('shows the not-found page when no files are selected', () => {
    renderController([]);

    expect(screen.getByText(notFoundPage)).toBeTruthy();
    expect(screen.queryByLabelText(viewerLabel)).toBeNull();
  });

  test('shows the not-found page when the selected file has no metadata match', async () => {
    renderController(['missing.bam']);

    await waitForUpdate(() =>
      expect(screen.getByText(notFoundPage)).toBeTruthy()
    );
    expect(screen.queryByLabelText(viewerLabel)).toBeNull();
  });

  test.each([
    ['second.bam', 'a short .bai index name'],
    ['sample.vcf.gz', 'a .tbi index'],
  ])('opens %s with %s', async filename => {
    renderController([filename]);

    await waitForTrack(filename);
  });

  test('opens files from localStorage when Redux has no selection', async () => {
    const previousSelection = localStorage.getItem(storageKey);
    localStorage.setItem(storageKey, JSON.stringify(['first.bam']));

    try {
      renderController(undefined);

      await waitForTrack('first.bam');
    } finally {
      if (previousSelection === null) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, previousSelection);
      }
    }
  });

  test.each([
    { storageValue: null, description: 'no saved selection' },
    { storageValue: 'null', description: 'an explicitly cleared selection' },
  ])('shows the not-found page with $description', ({ storageValue }) => {
    const previousSelection = localStorage.getItem(storageKey);

    try {
      if (storageValue === null) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, storageValue);
      renderController(undefined);

      expect(screen.getByText(notFoundPage)).toBeTruthy();
      expect(screen.queryByLabelText(viewerLabel)).toBeNull();
    } finally {
      if (previousSelection === null) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, previousSelection);
    }
  });

  test('ignores null metadata rows and file records with no usable UUID', async () => {
    server.use(
      metadata.query('getFileIdByName', () =>
        HttpResponse.json({
          data: {
            fileIdsFromFileName: [
              null,
              { file_name: 'first.bam', file_uuid: ' ' },
            ],
          },
        })
      )
    );
    renderController(['first.bam']);

    await waitForUpdate(() =>
      expect(screen.getByText(notFoundPage)).toBeTruthy()
    );
    expect(screen.queryByLabelText(viewerLabel)).toBeNull();
  });

  test('shows the metadata error on the page', async () => {
    server.use(
      metadata.query('getFileIdByName', () =>
        HttpResponse.json({ errors: [{ message: metadataErrorMessage }] })
      )
    );
    renderController(['first.bam']);

    await waitForUpdate(() => {
      expect(screen.getByText(inlineError).textContent).toContain(
        metadataErrorMessage
      );
    });
    expect(screen.queryByLabelText(viewerLabel)).toBeNull();
  });

  test('opens the track after the user retries a metadata failure', async () => {
    server.use(
      metadata.query('getFileIdByName', () =>
        HttpResponse.json({ errors: [{ message: metadataErrorMessage }] })
      )
    );
    renderController(['first.bam']);

    await waitForUpdate(() => expect(retryButton()).toBeTruthy());
    server.resetHandlers();
    fireEvent.click(retryButton());

    await waitForTrack('first.bam');
    expect(screen.queryByText(inlineError)).toBeNull();
  });
});

describe('reference metadata and catalog errors', () => {
  test('recovers when the user retries the reference metadata query', async () => {
    server.use(
      metadata.query('getJBrowseReferences', () =>
        HttpResponse.json({
          errors: [{ message: 'Reference lookup unavailable' }],
        })
      )
    );
    renderController(['first.bam']);

    await waitForUpdate(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'Unable to load JBrowse reference metadata.'
      );
      expect(retryButton()).toBeTruthy();
    });
    expect(screen.queryByLabelText(viewerLabel)).toBeNull();

    server.resetHandlers();
    fireEvent.click(retryButton());

    await waitForTrack('first.bam');
  });

  test.each([{ rows: null }, { rows: [] }])(
    'reports that no reference mappings were found for $rows',
    async ({ rows }) => {
      server.use(
        metadata.query('getJBrowseReferences', () =>
          HttpResponse.json({ data: { jbrowseReferences: rows } })
        )
      );
      renderController(['first.bam']);

      await waitForUpdate(() =>
        expect(screen.getByRole('alert').textContent).toBe(
          'No JBrowse reference mappings were found for the selected files.'
        )
      );
      expect(screen.queryByLabelText(viewerLabel)).toBeNull();
    }
  );

  test.each([
    {
      fileName: 'first.bam',
      studyCode: undefined,
      verifiedFile: 'sample.vcf.gz',
    },
    { fileName: 'sample.vcf.gz', studyCode: '  ', verifiedFile: 'first.bam' },
  ])(
    'rejects the whole selection when $fileName has no study code',
    async ({ fileName, studyCode, verifiedFile }) => {
      const lookup = jest.fn(() =>
        HttpResponse.json<{ data: ReferenceResponse }>({
          data: { jbrowseReferences: [bamReference] },
        })
      );
      const fetchFileUrl = jest.fn(() => fileUrlResponse('unexpected'));
      server.use(
        metadataHandler(
          files.map(file =>
            file.file_name === fileName
              ? { ...file, study_code: studyCode }
              : file
          )
        ),
        metadata.query<ReferenceResponse, ReferenceVariables>(
          'getJBrowseReferences',
          lookup
        ),
        http.get(`${fileServiceEndpoint}:id`, fetchFileUrl)
      );
      renderController([verifiedFile, fileName]);

      await waitForUpdate(() =>
        expect(screen.getByRole('alert').textContent).toBe(
          `Missing study metadata for the following selected files: ${fileName}.`
        )
      );
      expect(screen.queryByLabelText(viewerLabel)).toBeNull();
      expect(lookup).not.toHaveBeenCalled();
      expect(fetchFileUrl).not.toHaveBeenCalled();
    }
  );

  test.each([
    ['second.bam', undefined],
    ['second.bam', null],
    ['sample.vcf.gz', '   '],
    ['missing.bam', undefined],
  ])(
    'does not open mixed selections when %s has study code %s',
    async (filename, studyCode) => {
      const lookup = jest.fn(() =>
        HttpResponse.json<{ data: ReferenceResponse }>({
          data: { jbrowseReferences: [bamReference] },
        })
      );
      server.use(
        metadataHandler(
          files.map(file =>
            file.file_name === filename
              ? { ...file, study_code: studyCode }
              : file
          )
        ),
        metadata.query<ReferenceResponse, ReferenceVariables>(
          'getJBrowseReferences',
          lookup
        )
      );
      renderController(['first.bam', filename]);

      await waitForUpdate(() =>
        expect(screen.getByRole('alert').textContent).toBe(
          `Missing study metadata for the following selected files: ${filename}.`
        )
      );
      expect(screen.queryByLabelText(viewerLabel)).toBeNull();
      expect(lookup).not.toHaveBeenCalled();
    }
  );

  test.each([
    {
      error: 'Catalog unavailable',
      toastMessage: 'Unable to load the JBrowse reference catalog.',
    },
    {
      error: 'The catalog manifest is missing its release or URL.',
      toastMessage: 'The catalog manifest is missing its release or URL.',
    },
  ])(
    'shows the catalog failure and recovers on retry: $error',
    async ({ error, toastMessage }) => {
      const loadCatalog = jest
        .spyOn(referenceCatalog, 'loadReferenceCatalog')
        .mockRejectedValueOnce(new Error(error));

      try {
        renderController(['first.bam']);

        await waitForUpdate(() => {
          expect(screen.getByRole('alert').textContent).toBe(
            'Unable to load the JBrowse reference catalog.'
          );
          expect(
            screen.getByText(toastMessage, { selector: '[data-title]' })
          ).toBeTruthy();
          expect(retryButton()).toBeTruthy();
        });

        expect(screen.queryByLabelText(viewerLabel)).toBeNull();
        fireEvent.click(retryButton());

        await waitForTrack('first.bam');
        expect(loadCatalog).toHaveBeenCalledTimes(2);
      } finally {
        loadCatalog.mockRestore();
      }
    }
  );

  test.each([
    'Catalog unavailable',
    'The catalog manifest is missing its release or URL.',
  ])('does not notify after the viewer closes: %s', async message => {
    const releaseCatalog = deferred();
    const loadCatalog = jest
      .spyOn(referenceCatalog, 'loadReferenceCatalog')
      .mockImplementationOnce(async () => {
        await releaseCatalog.promise;
        throw new Error(message);
      });

    try {
      renderController(['first.bam'], { allowReopen: true });
      await waitForUpdate(() => expect(loadCatalog).toHaveBeenCalledTimes(1));
      fireEvent.click(screen.getByText('Close viewer', { selector: 'button' }));

      await act(async () => {
        releaseCatalog.resolve();
        await releaseCatalog.promise;
      });

      expect(screen.queryByText('Retry', { selector: 'button' })).toBeNull();
      expect(
        screen.queryByText(message, { selector: '[data-title]' })
      ).toBeNull();
    } finally {
      releaseCatalog.resolve();
      loadCatalog.mockRestore();
    }
  });
});

describe('file URLs and viewer lifecycle', () => {
  test('reports a missing file service endpoint', async () => {
    const previousEndpoint = env.REACT_APP_FILE_SERVICE_API;
    env.REACT_APP_FILE_SERVICE_API = undefined;

    try {
      renderController(['first.bam']);

      await waitForUpdate(() => {
        expect(screen.getByText(inlineError).textContent).toContain(
          'REACT_APP_FILE_SERVICE_API is not configured.'
        );
      });
    } finally {
      env.REACT_APP_FILE_SERVICE_API = previousEndpoint;
    }
  });

  test.each<[string, string[]]>([
    [
      'CanFam3.1',
      [
        'GCF_000002285.3_CanFam3.1_genomic.sorted.gff',
        'canFam3.ensGene.sorted.gff',
        'hg38tocanFam3.sorted.gff',
      ],
    ],
    [
      'ROS_Cfam_1.0',
      [
        'GCF_014441545.1_ROS_Cfam_1.0.ncbiRefSeq',
        'GCF_014441545.1_ROS_Cfam_1.0.ensGene',
      ],
    ],
    [
      'UU_Cfam_GSD_1.0',
      [
        'GCF_011100685.1_UU_Cfam_GSD_1.0.ncbiRefSeq',
        'GCF_011100685.1_UU_Cfam_GSD_1.0.ensGene',
      ],
    ],
  ])('shows only compatible annotations for %s', (id, trackIds) => {
    render(
      <JbrowseDetailView
        jbrowseFiles={[
          [
            {
              file_name: 'first.bam',
              file_type: 'bam',
              file_location: 'https://example.test/first.bam',
            },
            {
              file_name: 'first.bam.bai',
              file_type: 'bai',
              file_location: 'https://example.test/first.bam.bai',
            },
          ],
        ]}
        options={jBrowseOptions}
        resolvedReference={{
          reference: { ...bamReference, reference_id: id },
          catalogReference: {
            id,
            jbrowse: { name: id, sequence: { trackId: `reference_id_${id}` } },
            annotation_tracks: [
              ...trackIds,
              id === 'CanFam3.1'
                ? 'GCF_014441545.1_ROS_Cfam_1.0.ncbiRefSeq'
                : 'hg38tocanFam3.sorted.gff',
            ],
          },
        }}
      />
    );
    const viewer = screen.getByLabelText(viewerLabel);
    expect(
      Array.from(viewer.children, row => row.getAttribute('data-track-id'))
    ).toEqual(['my_alignments_track_1', ...trackIds]);
  });

  test('waits for a reference and shows only the variant track with default options', () => {
    const reference: ResolvedReference = {
      reference: bamReference,
      catalogReference: {
        id: 'CanFam3.1',
        jbrowse: { name: 'CanFam3.1', sequence: { trackId: 'ref-canfam3' } },
      },
    };
    const variantFiles: JbrowseFile[] = [
      {
        file_name: 'sample.vcf.gz',
        file_type: 'gz',
        file_location: 'https://example.test/sample.vcf.gz',
      },
      {
        file_name: 'sample.vcf.gz.tbi',
        file_type: 'tbi',
        file_location: 'https://example.test/sample.vcf.gz.tbi',
      },
    ];
    const { rerender } = render(<JbrowseDetailView />);

    expect(screen.queryByLabelText(viewerLabel)).toBeNull();
    rerender(<JbrowseDetailView resolvedReference={reference} />);
    expect(screen.queryByLabelText(viewerLabel)).toBeNull();
    rerender(
      <JbrowseDetailView
        jbrowseFiles={[variantFiles]}
        resolvedReference={reference}
      />
    );

    const viewer = screen.getByLabelText(viewerLabel);
    expect(Array.from(viewer.children, row => row.textContent)).toEqual([
      'sample.vcf.gz',
    ]);
    expect(viewer.getAttribute('data-location')).toBe(variantLocation);
    expect(viewer.getAttribute('data-reference-track')).toBe('ref-canfam3');
  });

  test('opens the selected BAM and VCF tracks together', async () => {
    renderController(['first.bam', 'sample.vcf.gz']);

    await waitForUpdate(() => {
      expect(screen.getByText('first.bam')).toBeTruthy();
      expect(screen.getByText('sample.vcf.gz')).toBeTruthy();
    });
  });

  test('shows an error when metadata has no file list', async () => {
    server.use(
      metadata.query('getFileIdByName', () =>
        HttpResponse.json({ data: { fileIdsFromFileName: null } })
      )
    );
    renderController(['first.bam']);

    await waitForUpdate(() =>
      expect(screen.getByText(/wrong data/i)).toBeTruthy()
    );
    expect(screen.queryByLabelText(viewerLabel)).toBeNull();
  });

  test('keeps a usable BAM track when another selected BAM has no index', async () => {
    const availableFiles = files.filter(
      file => file.file_uuid !== 'first-index'
    );
    server.use(metadataHandler(availableFiles));
    renderController(['first.bam', 'second.bam']);

    await waitForTrack('second.bam');
    expect(screen.queryByText('first.bam')).toBeNull();
  });

  test('opens the track after the user retries a file URL failure', async () => {
    server.use(
      http.get(
        `${fileServiceEndpoint}first-index`,
        () => new HttpResponse(null, { status: 503 })
      )
    );
    renderController(['first.bam']);

    await waitForUpdate(() => expect(retryButton()).toBeTruthy());
    expect(screen.queryByLabelText(viewerLabel)).toBeNull();

    server.resetHandlers();
    fireEvent.click(retryButton());

    await waitForTrack('first.bam');
  });

  test('keeps the current track after an earlier file URL response is released', async () => {
    const releaseFirstRequest = deferred();
    const firstResponseReady = deferred();
    let firstRequestStarted = false;
    server.use(
      http.get(`${fileServiceEndpoint}first-bam`, async () => {
        firstRequestStarted = true;
        await releaseFirstRequest.promise;
        firstResponseReady.resolve();
        return fileUrlResponse('first-bam');
      })
    );
    const selectFiles = renderController(['first.bam']);

    try {
      await waitForUpdate(() => {
        if (!firstRequestStarted) {
          throw new Error('The first BAM response has not been held yet');
        }
      });
      expect(screen.queryByLabelText(viewerLabel)).toBeNull();

      selectFiles(['second.bam']);
      await waitForTrack('second.bam');

      await act(async () => {
        releaseFirstRequest.resolve();
        await firstResponseReady.promise;
      });

      await waitForUpdate(() => {
        expect(screen.getByText('second.bam')).toBeTruthy();
        expect(screen.queryByText('first.bam')).toBeNull();
      });
    } finally {
      releaseFirstRequest.resolve();
    }
  });

  test('shows a fresh file-service failure when the viewer is reopened and recovers on retry', async () => {
    renderController(['first.bam'], { allowReopen: true });
    await waitForTrack('first.bam');

    fireEvent.click(screen.getByText('Close viewer', { selector: 'button' }));
    expect(screen.queryByLabelText(viewerLabel)).toBeNull();

    server.use(
      http.get(
        `${fileServiceEndpoint}:id`,
        () => new HttpResponse(null, { status: 503 })
      )
    );
    fireEvent.click(screen.getByText('Open viewer', { selector: 'button' }));

    await waitForUpdate(() => expect(retryButton()).toBeTruthy());
    expect(screen.queryByLabelText(viewerLabel)).toBeNull();

    server.resetHandlers();
    fireEvent.click(retryButton());
    await waitForTrack('first.bam');
  });
});
