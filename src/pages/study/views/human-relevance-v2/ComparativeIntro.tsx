import { C3DC_URL } from './constants';
import React from 'react';
import styled from '@emotion/styled';

const Intro = styled.div`
  margin: 0 44px;
  color: #000;
  header {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  header > svg {
    flex: 0 0 85px;
  }
  h2 {
    color: #01769d;
    font-family: 'Open Sans', sans-serif;
    font-size: 19px;
    font-weight: 700;
    font-style: normal;
    line-height: 25px;
    letter-spacing: 0.29px;
    vertical-align: middle;
    text-transform: uppercase;
  }
  > p {
    margin: 26px 0 0;
    color: #000;
    font-family: 'Open Sans', sans-serif;
    font-size: 18px;
    font-weight: 400;
    font-style: normal;
    line-height: 30px;
    letter-spacing: 0.2px;
  }
  @media (max-width: 1200px) {
    margin-inline: 24px;
  }
`;

const LinkRow = styled.div`
  display: grid;
  grid-template-columns: 186px minmax(0, 1fr);
  align-items: baseline;
  gap: 28px;
  margin-top: 24px;
  line-height: 24px;
  > span {
    color: #01769d;
    font-family: 'Open Sans', sans-serif;
    font-size: 17px;
    font-weight: 400;
    font-style: normal;
    line-height: 20px;
    letter-spacing: 0.002em;
    text-transform: uppercase;
  }
  a {
    color: #00579e;
    font-family: 'Open Sans', sans-serif;
    font-size: 16px;
    font-weight: 600;
    font-style: normal;
    line-height: 26px;
    letter-spacing: 0;
    overflow-wrap: anywhere;
    text-decoration: underline solid;
    text-underline-offset: 0;
    text-decoration-thickness: auto;
  }
  svg {
    margin-left: 8px;
    vertical-align: -2px;
  }
  @media (max-width: 600px) {
    grid-template-columns: 1fr;
    gap: 8px;
  }
`;

function ComparativeIcon() {
  return (
    <svg
      width="85"
      height="85"
      viewBox="0 0 85 85"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="42.5" cy="42.5" r="42.5" fill="#7D7D7D" fillOpacity="0.8" />
      <circle
        cx="42.5"
        cy="42.5"
        r="40.611"
        stroke="#26B893"
        strokeWidth="3.778"
      />
      <circle cx="42.5" cy="42.5" r="36.5" stroke="white" strokeWidth="4" />
      <g stroke="white" strokeWidth="1.7">
        <path d="M42 28v16M26 38v-2a1.7 1.7 0 0 1 1.7-1.7h28.6A1.7 1.7 0 0 1 58 36v2M42 51v9.5M37 60.5h10" />
        <rect x="25.83" y="20.85" width="32.35" height="6.93" rx="1.74" />
        <rect x="19.02" y="38.97" width="13.62" height="5.2" rx="1.74" />
        <rect x="51.37" y="38.97" width="13.62" height="5.2" rx="1.74" />
        <rect x="35.19" y="45.01" width="13.62" height="5.2" rx="1.74" />
        <rect x="23.28" y="57.95" width="13.62" height="5.2" rx="1.74" />
        <rect x="47.11" y="57.95" width="13.62" height="5.2" rx="1.74" />
        <path
          d="M29.075 23.667h6.6M38.337 23.667h1.833"
          strokeWidth="1.833"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export default function ComparativeIntro({ titleId }: { titleId: string }) {
  return (
    <Intro>
      <header>
        <ComparativeIcon />
        <h2 id={titleId}>
          Comparative data:
          <br />
          Childhood Cancer Clinical Data Commons (C3DC)
        </h2>
      </header>
      <p>
        This data in CCDI is part of a broader effort to connect canine and
        pediatric cancer research. Because dogs develop cancers that closely
        resemble many human pediatric cancers, findings from this study are
        shared with the C3DC to support comparative oncology studies — helping
        researchers translate insights across species and accelerate
        understanding of childhood cancer biology.
      </p>
      <LinkRow>
        <span>C3DC LINK</span>
        <div>
          <a href={C3DC_URL} target="_blank" rel="noopener noreferrer">
            {C3DC_URL.replace(/\/$/, '')}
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
        </div>
      </LinkRow>
    </Intro>
  );
}
