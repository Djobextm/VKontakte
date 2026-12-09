// ---------- Анимированные SVG-иконки (вместо эмодзи) ----------
const base = (size) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  className: 'icon',
});

export function IconHeart({ liked, size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`icon-heart ${liked ? 'icon-heart--liked' : ''} ${className}`}>
      <path
        d="M12 20.3C12 20.3 3.5 15.4 3.5 9.6C3.5 6.6 5.9 4.5 8.4 4.5C10 4.5 11.3 5.4 12 6.6C12.7 5.4 14 4.5 15.6 4.5C18.1 4.5 20.5 6.6 20.5 9.6C20.5 15.4 12 20.3 12 20.3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        fill={liked ? 'currentColor' : 'none'}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconPlay({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={className} fill="currentColor">
      <path d="M8 5.5C8 4.7 8.9 4.2 9.6 4.6L18.5 10.2C19.2 10.6 19.2 11.6 18.5 12L9.6 17.6C8.9 18 8 17.5 8 16.7V5.5Z" />
    </svg>
  );
}

export function IconPause({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={className} fill="currentColor">
      <rect x="7" y="4.5" width="3.4" height="15" rx="1.2" />
      <rect x="13.6" y="4.5" width="3.4" height="15" rx="1.2" />
    </svg>
  );
}

export function IconPrev({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={className} fill="currentColor">
      <rect x="5" y="5" width="2.2" height="14" rx="1.1" />
      <path d="M18.5 6.1C18.5 5.3 17.6 4.8 16.9 5.2L9.8 10.4C9.2 10.8 9.2 11.7 9.8 12.1L16.9 17.3C17.6 17.7 18.5 17.2 18.5 16.4V6.1Z" />
    </svg>
  );
}

export function IconNext({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={className} fill="currentColor">
      <rect x="16.8" y="5" width="2.2" height="14" rx="1.1" />
      <path d="M5.5 6.1C5.5 5.3 6.4 4.8 7.1 5.2L14.2 10.4C14.8 10.8 14.8 11.7 14.2 12.1L7.1 17.3C6.4 17.7 5.5 17.2 5.5 16.4V6.1Z" />
    </svg>
  );
}

export function IconVolume({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={className}>
      <path
        d="M4 9.5V14.5H7.2L11.3 17.8C12 18.3 12.9 17.8 12.9 17V7C12.9 6.2 12 5.7 11.3 6.2L7.2 9.5H4Z"
        fill="currentColor"
      />
      <path className="icon-wave icon-wave--1" d="M15.5 9.5C16.2 10.2 16.6 11 16.6 12C16.6 13 16.2 13.8 15.5 14.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path className="icon-wave icon-wave--2" d="M17.8 7.2C19 8.4 19.7 10.1 19.7 12C19.7 13.9 19 15.6 17.8 16.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function IconPlus({ size = 17, className = '' }) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 5.5V18.5M5.5 12H18.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function IconCheck({ size = 17, className = '' }) {
  return (
    <svg {...base(size)} className={className}>
      <path className="icon-check-path" d="M5 12.5L10 17.5L19 7" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconTrash({ size = 17, className = '' }) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M5 7H19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9.5 7V5.6C9.5 5 10 4.5 10.6 4.5H13.4C14 4.5 14.5 5 14.5 5.6V7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M6.5 7L7.3 18.2C7.4 19 8 19.5 8.8 19.5H15.2C16 19.5 16.6 19 16.7 18.2L17.5 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10.3 10.5V16M13.7 10.5V16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconNote({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={className} fill="currentColor">
      <path d="M9.5 17.2C9.5 18.6 8.4 19.7 7 19.7C5.6 19.7 4.5 18.6 4.5 17.2C4.5 15.8 5.6 14.7 7 14.7C7.5 14.7 7.9 14.8 8.3 15V6.3C8.3 5.8 8.6 5.4 9.1 5.3L17.6 3.1C18.3 2.9 19 3.5 19 4.2V15.4C19 16.8 17.9 17.9 16.5 17.9C15.1 17.9 14 16.8 14 15.4C14 14 15.1 12.9 16.5 12.9C17 12.9 17.5 13.1 17.9 13.3V7L10.3 9V17.2H9.5Z" />
    </svg>
  );
}

export function IconFlag({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M6 20V4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M6 5.5C8.5 4 10.5 7 13.5 5.5C15 4.8 16.5 4.8 18 5.5V12.5C16.5 11.8 15 11.8 13.5 12.5C10.5 14 8.5 11 6 12.5V5.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function IconComment({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={className}>
      <path
        d="M12 4.5C16.7 4.5 20.5 7.7 20.5 11.7C20.5 15.7 16.7 18.9 12 18.9C10.9 18.9 9.9 18.7 9 18.4L4.7 19.5L5.9 15.9C4.7 14.8 3.5 13.4 3.5 11.7C3.5 7.7 7.3 4.5 12 4.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Equalizer({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={`equalizer ${className}`} fill="currentColor">
      <rect className="eq-bar eq-bar--1" x="4" y="9" width="3" height="8" rx="1.5" />
      <rect className="eq-bar eq-bar--2" x="10.5" y="6" width="3" height="12" rx="1.5" />
      <rect className="eq-bar eq-bar--3" x="17" y="9" width="3" height="8" rx="1.5" />
    </svg>
  );
}

export function IconLock({ size = 14, className = '' }) {
  return (
    <svg {...base(size)} className={`icon-lock ${className}`}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 10.5V8a4 4 0 1 1 8 0v2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="15.2" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function IconLyrics({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5.5 11.5C5.5 15.1 8.4 18 12 18C15.6 18 18.5 15.1 18.5 11.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 18V21M8.5 21H15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
