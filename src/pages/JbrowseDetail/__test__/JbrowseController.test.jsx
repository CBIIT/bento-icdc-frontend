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
import { configureStore } from '@reduxjs/toolkit';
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
import { MemoryRouter } from 'react-router-dom';
import { toast, Toaster } from 'sonner';
import JbrowseController from '../JbrowseController';

jest.mock('@apollo/client', () => jest.requireActual('@apollo/client'));

jest.mock('../../../utils/env', () => ({
  __esModule: true,
  default: { REACT_APP_FILE_SERVICE_API: 'http://localhost/files/' },
}));

// Use the real track and session models with a DOM rendering boundary.
jest.mock('bento-jbrowse', () => ({
  ...jest.requireActual(
    'bento-jbrowse/lib/components/JBrowseComponent/JBrowseProperties'
  ),
  JBrowseComponent: ({ tracks }) => (
    <section aria-label="Genome viewer">
      {tracks.map(track => (
        <p key={track.trackId}>{track.name}</p>
      ))}
    </section>
  ),
}));

const graphqlEndpoint = 'http://localhost/graphql';
const fileServiceEndpoint = 'http://localhost/files/';
const metadata = graphql.link(graphqlEndpoint);
const viewerLabel = 'Genome viewer';
const storageKey = 'jbrowseFiles';
const notFoundPage = /page not found/i;
const inlineError = /an error has occurred in loading component/i;
const metadataErrorMessage = 'Metadata unavailable';

const files = [
  { file_uuid: 'first-bam', file_name: 'first.bam' },
  { file_uuid: 'first-index', file_name: 'first.bam.bai' },
  { file_uuid: 'second-bam', file_name: 'second.bam' },
  { file_uuid: 'second-index', file_name: 'second.bai' },
  { file_uuid: 'variant', file_name: 'sample.vcf.gz' },
  { file_uuid: 'variant-index', file_name: 'sample.vcf.gz.tbi' },
];

function metadataHandler(availableFiles = files) {
  return metadata.query('getFileIdByName', ({ variables }) =>
    HttpResponse.json({
      data: {
        fileIdsFromFileName: availableFiles.filter(file =>
          variables.file_name.includes(file.file_name)
        ),
      },
    })
  );
}

function fileUrlResponse(id) {
  return HttpResponse.text(`https://files.example.test/${id}`);
}

const server = setupServer(
  metadataHandler(),
  http.get(`${fileServiceEndpoint}:id`, ({ params }) =>
    fileUrlResponse(params.id)
  )
);
const theme = createTheme();
const selectFilesAction = 'test/selectJbrowseFiles';
const clientDisposers = [];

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

function selectionState(filesName) {
  return { jbrowseView: { jbrowseFiles: { filesName } } };
}

function ReopenableViewer({ children }) {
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

function renderController(selectedFiles, { allowReopen = false } = {}) {
  const initialState = selectionState(selectedFiles);
  const store = configureStore({
    reducer(state = initialState, action) {
      return action.type === selectFilesAction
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
    <JbrowseController match={{ params: { diplayMode: 'multiFilesView' } }} />
  );

  render(
    <Provider store={store}>
      <ApolloProvider client={apolloClient}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider theme={theme}>
            <MemoryRouter>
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

  return filenames => {
    act(() => {
      store.dispatch({ type: selectFilesAction, payload: filenames });
    });
  };
}

// Let the legacy Testing Library wait API poll while React flushes client updates.
async function waitForUpdate(assertion) {
  await wait(async () => {
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });
    assertion();
  });
}

function waitForTrack(filename) {
  return waitForUpdate(() => expect(screen.getByText(filename)).toBeTruthy());
}

function retryButton() {
  return screen.getByText('Retry', { selector: 'button' });
}

function deferred() {
  let resolve;
  const promise = new Promise(resolvePromise => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

describe('file selection and metadata', () => {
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

describe('file URLs and viewer lifecycle', () => {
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
