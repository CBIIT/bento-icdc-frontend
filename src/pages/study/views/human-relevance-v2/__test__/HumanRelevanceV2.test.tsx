import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import HumanRelevanceV2 from '../HumanRelevanceV2';
import ComparativeSummary from '../ComparativeSummary';

// The shared table owns selection, sorting, pagination, and exports.
jest.mock('../../../../../components/PaginatedTable/TableView', () => ({
  __esModule: true,
  default: () => null,
}));

const artwork = {
  src: '/bone-cancer.svg',
  alt: 'Canine and human bone cancer',
};

it('opens the comparison artwork in a dialog and lets the user return to the study', async () => {
  render(<HumanRelevanceV2 artwork={artwork} />);
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(
    screen.getByRole('button', { name: 'Expand comparison artwork' })
  );
  const dialog = screen.getByRole('dialog', {
    name: 'Osteosarcoma in comparative oncology',
  });
  expect(
    within(dialog).getByRole('img', { name: artwork.alt }).getAttribute('src')
  ).toBe(artwork.src);
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Close comparison artwork' })
  );
  expect(
    await screen.findByRole('region', { name: 'Human relevance overview' })
  ).toBeTruthy();
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('shows the study information and provides navigation to comparative data and NCI', () => {
  render(
    <HumanRelevanceV2
      artwork={artwork}
      data={{
        human_relevance_statement:
          'Canine findings inform pediatric cancer research.',
        relevant_human_genes: ['TP53', null, '', 'RB1'],
        relevant_human_pathways: ['Cell cycle'],
        relevant_experimental_therapeutic_intervention: ['Targeted therapy'],
        nci_link_to_relevant_human_cancer: 'https://www.cancer.gov/types/bone',
      }}
    />
  );

  expect(
    screen.getByText('Canine findings inform pediatric cancer research.')
  ).toBeTruthy();
  expect(screen.getByText('TP53, RB1')).toBeTruthy();
  expect(screen.getByText('Cell cycle')).toBeTruthy();
  expect(screen.getByText('Targeted therapy')).toBeTruthy();
  const jumpLink = screen.getByRole('link', { name: /Scroll down to view/ });
  const destination = document.getElementById(
    jumpLink.getAttribute('href')!.slice(1)
  );
  expect(destination).toBe(
    screen.getByRole('region', { name: /Comparative data:/i })
  );
  expect(
    screen
      .getByRole('link', { name: /https:\/\/www.cancer.gov/ })
      .getAttribute('href')
  ).toBe('https://www.cancer.gov/types/bone');
  for (const link of screen.getAllByRole('link', {
    name: /clinicalcommons|View All Comparable/,
  })) {
    expect(link.getAttribute('href')).toBe(
      'https://clinicalcommons.ccdi.cancer.gov/'
    );
  }
});

it('explains missing study information and omits the NCI link when unavailable', () => {
  render(<HumanRelevanceV2 artwork={artwork} />);
  expect(
    screen.getByText(
      'Human relevance information is not available for this study.'
    )
  ).toBeTruthy();
  expect(screen.getAllByText('No data available.')).toHaveLength(3);
  expect(screen.queryByText('NCI disease link')).toBeNull();
  expect(
    screen.getByRole('link', { name: /Scroll down to view/ })
  ).toBeTruthy();
});

it('shows the supplied C3DC totals and updates when they change', () => {
  const { rerender } = render(
    <ComparativeSummary
      totals={{ studies: 2, participants: 1500, samples: 1700, files: 2400 }}
    />
  );
  const countFor = (label: string) =>
    screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent;
  expect(countFor('Studies')).toBe('2');
  expect(countFor('Participants')).toBe('1,500');
  expect(countFor('Samples')).toBe('1,700');
  expect(countFor('Files')).toBe('2,400');

  rerender(
    <ComparativeSummary
      totals={{ studies: 0, participants: 0, samples: 0, files: 0 }}
    />
  );
  for (const label of ['Studies', 'Participants', 'Samples', 'Files']) {
    expect(countFor(label)).toBe('0');
  }
});
