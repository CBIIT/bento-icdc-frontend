import React from 'react';
import styled from '@emotion/styled';
import { Tooltip } from '@material-ui/core';

export const TwoLineHeader = styled.span`
  font-family: Raleway, sans-serif;
  font-size: 15px;
  font-weight: 600;
  font-style: normal;
  letter-spacing: 0;
  line-height: 24px;
  vertical-align: middle;
`;

export function CountHeader({ label }: { label: string }) {
  const tooltip =
    label === 'Participants'
      ? 'Participants with comparable cancer.'
      : `${label} derived from participants with comparable cancer`;

  return (
    <TwoLineHeader>
      <span style={{ whiteSpace: 'nowrap' }}>
        Number of{' '}
        <Tooltip title={tooltip} arrow>
          <span
            role="button"
            tabIndex={0}
            aria-label={`About number of ${label.toLowerCase()}`}
            onClick={event => event.stopPropagation()}
            onKeyDown={event => event.stopPropagation()}
            style={{
              display: 'inline-flex',
              verticalAlign: 'middle',
              cursor: 'pointer',
              marginLeft: 3,
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M8 1.5a6 6 0 0 0-5.2 9L2 14l3.5-1A6 6 0 1 0 8 1.5Z"
                stroke="#365f85"
                strokeWidth="1.3"
              />
              <path d="M8 7v4M8 4.5v.5" stroke="#365f85" strokeWidth="1.5" />
            </svg>
          </span>
        </Tooltip>
      </span>
      <br />
      {label}
    </TwoLineHeader>
  );
}
