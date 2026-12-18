import React, { useState } from 'react';
import styled from '@emotion/styled';
import ComparisonArtworkDialog from './ComparisonArtworkDialog';

const Hero = styled.section`
  position: relative;
  display: grid;
  grid-template-columns: 44% 56%;
  min-height: 428px;
  background: #050508;
  color: #fff;

  .hero-copy {
    position: relative;
    z-index: 1;
    padding: 42px 0 26px 44px;
  }
  h2 {
    color: #c2c9cb;
    font-family: 'Open Sans', sans-serif;
    font-size: 19px;
    font-weight: 700;
    font-style: normal;
    line-height: 25px;
    letter-spacing: 0.29px;
    vertical-align: middle;
    text-transform: uppercase;
  }
  .hero-statement {
    margin: 70px 0 0;
    max-width: 640px;
    color: #fff;
    font-family: 'Open Sans', sans-serif;
    font-size: 18px;
    font-weight: 400;
    font-style: normal;
    line-height: 30px;
    letter-spacing: 0.2px;
  }
  .hero-links {
    display: grid;
    gap: 20px;
    margin-top: 32px;
  }
  .hero-link-row {
    display: grid;
    grid-template-columns: 32px 218px minmax(0, 1fr);
    gap: 10px;
    align-items: center;
    font-size: 16px;
    line-height: 22px;
  }
  .hero-link-label {
    color: #c2c9cb;
    font-family: 'Open Sans', sans-serif;
    font-size: 17px;
    font-weight: 400;
    font-style: normal;
    line-height: 20px;
    letter-spacing: 0.002em;
    text-transform: uppercase;
  }
  a {
    color: #fff;
    overflow-wrap: anywhere;
  }
  a:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 4px;
  }
  .hero-comparative-link,
  .hero-disease-link {
    color: #fff;
    font-family: 'Open Sans', sans-serif;
    font-size: 16px;
    font-weight: 600;
    font-style: normal;
    line-height: 26px;
    letter-spacing: 0;
    text-decoration: underline solid;
    text-underline-offset: 0;
    text-decoration-thickness: auto;
  }
  .hero-comparative-link {
    text-decoration: none;
  }
  .hero-artwork {
    width: 100%;
    height: 100%;
    min-height: 428px;
    object-fit: contain;
    align-self: center;
  }
  .hero-expand {
    position: absolute;
    top: 12px;
    right: 14px;
    color: #c2c9cb;
    text-decoration: none;
    background: transparent;
    border: 0;
    padding: 4px;
    font: inherit;
    cursor: pointer;
    &:focus-visible {
      outline: 2px solid #fff;
      outline-offset: 4px;
    }
  }
  @media (max-width: 1200px) {
    grid-template-columns: 1fr 1fr;
    .hero-copy {
      padding: 32px 24px;
    }
    .hero-statement {
      margin-top: 32px;
    }
    .hero-link-row {
      grid-template-columns: 32px minmax(0, 1fr);
    }
    .hero-link-row > a {
      grid-column: 2;
    }
  }
  @media (max-width: 700px) {
    grid-template-columns: 1fr;
    .hero-artwork {
      min-height: 0;
      height: auto;
    }
  }
`;

function LinkIcon({ down = false }: { down?: boolean }) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="15" stroke="#c2c9cb" />
      {down ? (
        <path d="M16 8v16m-6-6 6 6 6-6" stroke="#c2c9cb" strokeWidth="2" />
      ) : (
        <g stroke="#c2c9cb" strokeWidth="2" strokeLinecap="round">
          <path d="m14 12 3-3a5 5 0 0 1 7 7l-3 3M18 20l-3 3a5 5 0 0 1-7-7l3-3M12 20l8-8" />
        </g>
      )}
    </svg>
  );
}

export default function HumanRelevanceHero({
  statement,
  nciLink,
  comparativeId,
  artwork,
}: {
  statement?: string | null;
  nciLink?: string | null;
  comparativeId: string;
  artwork: { src: string; alt: string };
}) {
  const [artworkOpen, setArtworkOpen] = useState(false);
  return (
    <Hero aria-label="Human relevance overview">
      <div className="hero-copy">
        <h2>Relevance of this work to human bone cancer</h2>
        <p className="hero-statement">
          {statement ||
            'Human relevance information is not available for this study.'}
        </p>
        <div className="hero-links">
          <div className="hero-link-row">
            <LinkIcon down />
            <span className="hero-link-label">
              Human pediatric
              <br />
              comparative data
            </span>
            <a
              className="hero-comparative-link"
              href={`#${comparativeId}`}
              onClick={event => {
                event.preventDefault();
                document.getElementById(comparativeId)?.scrollIntoView();
              }}
            >
              Scroll down to view the C3DC Comparative Data Table
            </a>
          </div>
          {nciLink && (
            <div className="hero-link-row">
              <LinkIcon />
              <span className="hero-link-label">NCI disease link</span>
              <a
                className="hero-disease-link"
                href={nciLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                {nciLink} <span aria-hidden="true">↗</span>
              </a>
            </div>
          )}
        </div>
      </div>
      <img className="hero-artwork" src={artwork.src} alt={artwork.alt} />
      <button
        className="hero-expand"
        type="button"
        onClick={() => setArtworkOpen(true)}
        aria-label="Expand comparison artwork"
        aria-haspopup="dialog"
      >
        ↗
      </button>
      <ComparisonArtworkDialog
        open={artworkOpen}
        onClose={() => setArtworkOpen(false)}
        artwork={artwork}
      />
    </Hero>
  );
}
