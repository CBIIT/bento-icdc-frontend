import { COMPARATIVE_DIAGNOSIS, C3DC_URL } from './constants';
import React from 'react';
import styled from '@emotion/styled';
import StatIcon from './ComparativeStatIcon';

const Banner = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 24px;
  min-height: 120px;
  box-sizing: border-box;
  padding: 20px 40px;
  background: #496293;
  color: #fff;
  h3 {
    color: #fff;
    font-family: 'Open Sans', sans-serif;
    font-size: 17px;
    line-height: 20px;
    font-weight: 400;
    font-style: normal;
    letter-spacing: 0.02em;
    vertical-align: middle;
    text-transform: uppercase;
  }
  h3 strong {
    display: block;
    font-size: 19px;
    font-weight: 700;
  }
  a {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border: 1.25px solid #fff;
    border-radius: 8px;
    background: #1d79a8;
    color: #fff;
    font-family: Lato, sans-serif;
    font-size: 16px;
    font-weight: 400;
    font-style: normal;
    line-height: 16px;
    letter-spacing: 0;
    text-decoration: none;
    &:hover {
      background: #16668f;
    }
    &:focus-visible {
      outline: 2px solid #fff;
      outline-offset: 3px;
    }
    svg {
      flex-shrink: 0;
    }
  }
  @media (max-width: 600px) {
    padding: 20px;
  }
`;

const Counts = styled.div`
  > p {
    margin: 0 0 12px;
    text-align: center;
    color: #cbd1dd;
    font-family: 'Open Sans', sans-serif;
    font-size: 17px;
    font-weight: 400;
    font-style: normal;
    line-height: 24px;
    letter-spacing: 0.002em;
    vertical-align: middle;
    text-transform: uppercase;
  }
  dl {
    display: flex;
    flex-wrap: wrap;
    gap: 28px;
    margin: 0;
  }
  dl > div {
    display: grid;
    grid-template-columns: 40px auto;
    gap: 0 12px;
    align-items: center;
  }
  svg {
    grid-row: 1 / 3;
    width: 40px;
    height: 34px;
  }
  dt {
    grid-column: 2;
    grid-row: 2;
    color: #fff;
    font-family: Inter, sans-serif;
    font-size: 14px;
    font-weight: 400;
    font-style: normal;
    line-height: 15px;
    letter-spacing: 0.005em;
    vertical-align: middle;
  }
  dd {
    grid-column: 2;
    grid-row: 1;
    margin: 0;
    color: #fff;
    font-family: Inter, sans-serif;
    font-size: 17px;
    font-weight: 600;
    font-style: normal;
    line-height: 17px;
    letter-spacing: 0.05px;
    vertical-align: middle;
  }
`;

type SummaryStudy = { participants: number; samples: number; files: number };

export default function ComparativeSummary({
  studies,
}: {
  studies: SummaryStudy[];
}) {
  const totals = studies.reduce(
    (sum, study) => ({
      participants: sum.participants + study.participants,
      samples: sum.samples + study.samples,
      files: sum.files + study.files,
    }),
    { participants: 0, samples: 0, files: 0 }
  );
  const stats = [
    ['Studies', studies.length],
    ['Participants', totals.participants],
    ['Samples', totals.samples],
    ['Files', totals.files],
  ] as const;

  return (
    <Banner>
      <h3>
        Comparative data within C3DC for:
        <strong>{COMPARATIVE_DIAGNOSIS}</strong>
      </h3>
      <Counts>
        <p>Comparative data available for:</p>
        <dl>
          {stats.map(([label, count]) => (
            <div key={label}>
              <StatIcon type={label} />
              <dt>{label}</dt>
              <dd>{count.toLocaleString('en-US')}</dd>
            </div>
          ))}
        </dl>
      </Counts>
      <a href={C3DC_URL} target="_blank" rel="noopener noreferrer">
        View All Comparable Data in C3DC
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M9 0v2h3.6L6 8.6 7.4 10 14 3.4V7h2V0H9ZM0 2v14h14V8l-2 2v4H2V4h4l2-2H0Z" />
        </svg>
      </a>
    </Banner>
  );
}
