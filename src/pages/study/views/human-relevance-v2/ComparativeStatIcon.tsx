import React from 'react';

export default function StatIcon({ type }: { type: string }) {
  return (
    <svg
      viewBox="0 0 40 34"
      fill="none"
      stroke="white"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      {type === 'Studies' && (
        <>
          <path d="M2 11v20h36V11M6 7l14 4 14-4v20l-14 4-14-4V7Zm14 4v20M9 13l8 2M9 17l8 2M12 22l5 1M23 15l8-2M23 19l8-2M23 23l8-2" />
        </>
      )}
      {type === 'Participants' && (
        <>
          <circle cx="11" cy="6" r="4" />
          <circle cx="29" cy="6" r="4" />
          <ellipse cx="20" cy="12" rx="10" ry="9" />
          <ellipse cx="20" cy="17" rx="5" ry="3.5" />
          <path d="M12 20c-6 1-10 5-8 7 2 2 5-1 7-3M28 20c6 1 10 5 8 7-2 2-5-1-7-3M12 22c-2 6 1 10 8 10s10-4 8-10M18 22l-2 4M22 22l2 4" />
          <ellipse cx="12" cy="29" rx="4" ry="4" fill="#496293" />
          <ellipse cx="28" cy="29" rx="4" ry="4" fill="#496293" />
          <circle cx="16" cy="11" r="1" fill="white" />
          <circle cx="24" cy="11" r="1" fill="white" />
          <path d="M20 15v2" />
        </>
      )}
      {type === 'Samples' && (
        <>
          <path d="M4 12h32v19H4zM1 33h38M6 4h8M16 4h8M26 4h8" />
          {[7, 17, 27].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 4v21a3 3 0 0 0 6 0V4`} />
              <path d={`M${x} ${17 - i * 2}h6`} />
            </g>
          ))}
        </>
      )}
      {type === 'Files' && (
        <>
          <path d="M4 13h32v18H4zM4 13l5-9h22l5 9M10 13V3h20v10M9 10h22M15 20v2h10v-2M13 6h2M17 6h10" />
        </>
      )}
    </svg>
  );
}
