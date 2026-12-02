import React from 'react';
import '@testing-library/jest-dom/extend-expect';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ReleaseCard } from '../news/ReleaseCard';
import { ReleaseDialog } from '../news/ReleaseDialog';
import { RELEASE_CARD_CONFIGS } from '../news/constants';
import { useGitHubReleases } from '../news/useGitHubReleases';

jest.mock('../news/useGitHubReleases', () => ({
  useGitHubReleases: jest.fn(),
}));

const release = {
  label: 'Version:',
  value: '4.2.0',
  date: 'Nov 27, 2026',
};

describe.each([
  ['software', 'RELEASE:'],
  ['dataModel', 'VERSION:'],
])('%s release labels', (releaseType, expectedLabel) => {
  const config = RELEASE_CARD_CONFIGS[releaseType];
  const releaseName = `${expectedLabel} ${release.value} ${release.date}`;
  // Older accessibility helpers insert a space between the label and colon.
  const matchesReleaseName = name => name.replace(/\s+:/g, ':') === releaseName;

  beforeEach(() => {
    useGitHubReleases.mockReturnValue({ data: [release], isError: false });
  });

  it('uses the configured label in the card and opens the matching dialog', () => {
    render(<ReleaseCard title={config.singularTitle} config={config} />);

    const row = screen.getByRole('button', { name: matchesReleaseName });
    expect(within(row).getByText(expectedLabel)).toBeVisible();
    expect(within(row).getByText(release.value)).toBeVisible();
    expect(within(row).getByText(release.date)).toBeVisible();

    fireEvent.click(row);

    expect(
      screen.getByRole('dialog', { name: matchesReleaseName })
    ).toBeVisible();
  });

  it('uses the configured label in the dialog heading', () => {
    render(
      <ReleaseDialog release={release} config={config} onClose={jest.fn()} />
    );

    const heading = screen.getByRole('heading', { name: matchesReleaseName });
    expect(within(heading).getByText(expectedLabel)).toBeVisible();
    expect(within(heading).getByText(release.value)).toBeVisible();
    expect(within(heading).getByText(release.date)).toBeVisible();
  });
});
