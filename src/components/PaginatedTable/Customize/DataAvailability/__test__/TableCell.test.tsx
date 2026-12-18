import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import DataAvailabilityCellView from '../TableCell';

it('shows only available links for the current study', async () => {
  const { container } = render(
    <DataAvailabilityCellView
      dataField="CRDCLinksText"
      clinical_study_designation="STUDY-1"
      interOpData={{
        externalDataOverview: [
          {
            clinical_study_designation: 'STUDY-1',
            CRDCLinks: [
              { repository: 'Missing', url: null },
              { repository: 'Omitted' },
              { repository: 'Blank', url: '  ' },
              { repository: 'Failed', url: 'aPi FaIlEd' },
              { repository: 'TCIA', url: 'https://example.org/tcia' },
              { repository: 'IDC', url: 'https://example.org/idc' },
            ],
          },
          {
            clinical_study_designation: 'STUDY-2',
            CRDCLinks: [
              { repository: 'Other', url: 'https://example.org/other' },
            ],
          },
        ],
      }}
    />
  );
  fireEvent.mouseOver(container.querySelector('svg')!);
  const tooltip = await screen.findByRole('tooltip');
  expect(
    within(tooltip).queryByText(/Missing|Omitted|Blank|Failed/)
  ).toBeNull();
  expect(within(tooltip).getAllByRole('link')).toHaveLength(2);
  expect(
    within(tooltip)
      .getByRole('link', { name: /TCIA.*ICDC-STUDY-1/ })
      .getAttribute('href')
  ).toBe('https://example.org/tcia');
  expect(
    within(tooltip)
      .getByRole('link', { name: /IDC.*ICDC-STUDY-1/ })
      .getAttribute('href')
  ).toBe('https://example.org/idc');
  expect(within(tooltip).queryByText(/Other/)).toBeNull();
  expect(within(tooltip).getAllByRole('img')).toHaveLength(2);
});

it.each([
  null,
  undefined,
  [],
  [null],
  [{ url: null }],
  [{ url: '  ' }],
  [{ url: 'API failed' }],
])('does not show other studies links when current links are %j', CRDCLinks => {
  const { container } = render(
    <DataAvailabilityCellView
      dataField="CRDCLinksText"
      CRDCLinksText={1}
      clinical_study_designation="STUDY-1"
      interOpData={{
        externalDataOverview: [
          null,
          { clinical_study_designation: 'STUDY-1', CRDCLinks },
          {
            clinical_study_designation: 'STUDY-2',
            CRDCLinks: [
              { repository: 'Other', url: 'https://example.org/other' },
            ],
          },
        ],
      }}
    />
  );
  expect(container.querySelector('svg')).toBeNull();
});

it.each([0, 3])(
  'preserves the indicator behavior for a file count of %s',
  async count => {
    const { container } = render(
      <DataAvailabilityCellView
        dataField="numberOfCaseFiles"
        numberOfCaseFiles={count}
      />
    );
    const icon = container.querySelector('svg');
    if (count === 0) {
      expect(icon).toBeNull();
    } else {
      fireEvent.mouseOver(icon!);
      expect((await screen.findByRole('tooltip')).textContent).toBe(
        '3 Case File(s)'
      );
    }
  }
);
