import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  configureStore,
  type Reducer,
  type UnknownAction,
} from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import {
  tooltipErrMsg,
  tooltipMsg1,
  tooltipMsg2,
} from '../../../bento/JBrowseData';
import ViewJBrowseButton from '../components/JBrowseViewBtn';
import { initMultiview } from '../store/jborwse.reducer';

jest.mock('../../../bento-core', () => ({
  ToolTip: ({
    title,
    children,
  }: {
    title: React.ReactNode;
    children: React.ReactNode;
  }) => (
    <>
      {children}
      <div role="tooltip">{title}</div>
    </>
  ),
}));

jest.mock('../../../store', () => ({
  __esModule: true,
  default: { dispatch: jest.fn() },
}));

const storageKey = 'jbrowseFiles';
const browserButton = () =>
  screen.getByRole('button', { name: /view in.*jbrowse/i });
const { default: appStore } = jest.requireMock<{
  default: { dispatch: jest.Mock<void, [UnknownAction]> };
}>('../../../store');
const { jbrowseView } = jest.requireActual<{ jbrowseView: Reducer<object> }>(
  '../store/jborwse.reducer'
);

const createSelectionStore = () => configureStore({ reducer: jbrowseView });

let originalSelection: string | null;
let selectionStore: ReturnType<typeof createSelectionStore>;

beforeEach(() => {
  originalSelection = localStorage.getItem(storageKey);
  selectionStore = createSelectionStore();
  appStore.dispatch.mockImplementation(selectionStore.dispatch);
});

afterEach(() => {
  appStore.dispatch.mockReset();
  if (originalSelection === null) localStorage.removeItem(storageKey);
  else localStorage.setItem(storageKey, originalSelection);
});

function renderButton(
  {
    disable,
    selectedFileNames,
  }: { disable?: boolean; selectedFileNames?: string[] },
  dashboardFiles?: string[]
) {
  const state = {
    dashboardTab: dashboardFiles && {
      dataFileSelected: { selectedRowInfo: dashboardFiles },
    },
  };
  const store = configureStore({ reducer: () => state });
  return render(
    <Provider store={store}>
      <MemoryRouter>
        <ViewJBrowseButton
          disable={disable}
          selectedFileNames={selectedFileNames}
        />
      </MemoryRouter>
    </Provider>
  );
}

test('opens the viewer in a new tab and persists the normalized selection', () => {
  renderButton({
    selectedFileNames: ['reads.bam', 'reads.bam.bai', 'calls.vcf.gz'],
  });
  const link = screen.getByRole('link');
  expect(link.getAttribute('href')).toBe('/jBrowse/multiFilesView');
  expect(link.getAttribute('target')).toBe('_blank');
  expect(screen.getByRole('tooltip').textContent).toBe(tooltipMsg2);

  link.addEventListener('click', event => event.preventDefault());
  fireEvent.click(browserButton());

  expect(selectionStore.getState()).toMatchObject({
    jbrowseFiles: { filesName: ['reads.bam', 'calls.vcf.gz'] },
  });
  expect(localStorage.getItem(storageKey)).toBe(
    JSON.stringify(['reads.bam', 'calls.vcf.gz'])
  );
});

test('uses dashboard selections and warns when they exceed the viewer limit', () => {
  renderButton({}, ['one.bam', 'two.bam', 'three.bam', 'four.bam']);

  expect(screen.getByRole('tooltip').textContent).toContain(tooltipErrMsg);
  expect(getComputedStyle(screen.getByRole('link')).pointerEvents).toBe('none');
});

test('an explicitly empty selection takes precedence over dashboard files', () => {
  renderButton({ selectedFileNames: [] }, ['reads.bam']);

  expect(screen.getByRole('tooltip').textContent).toBe(tooltipMsg1);
  expect(getComputedStyle(screen.getByRole('link')).pointerEvents).toBe('none');
});

test('blocks a launch while the button is disabled', () => {
  renderButton({ disable: true, selectedFileNames: ['reads.bam'] });

  expect(browserButton().hasAttribute('disabled')).toBe(true);
  expect(screen.getByRole('tooltip').textContent).toBe(tooltipMsg1);
  fireEvent.click(browserButton());
  expect(appStore.dispatch).not.toHaveBeenCalled();
});

test('restores a selection persisted by another tab', () => {
  localStorage.setItem(storageKey, JSON.stringify(['reads.bam']));

  initMultiview();

  expect(selectionStore.getState()).toMatchObject({
    jbrowseFiles: ['reads.bam'],
  });
});
