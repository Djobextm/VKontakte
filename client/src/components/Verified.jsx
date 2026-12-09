import React from 'react';

export default function Verified({ size = 16, title = 'Подтверждённая страница' }) {
  return (
    <svg
      className="verified-badge"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      aria-label={title}
      style={{ verticalAlign: '-2px', marginLeft: 4, flexShrink: 0 }}
    >
      <circle cx="8" cy="8" r="8" fill="#3F8AE0" />
      <path
        d="M4.4 8.3l2.4 2.4 4.8-5"
        stroke="#fff"
        strokeWidth="1.7"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
