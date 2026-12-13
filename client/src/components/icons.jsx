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

// ---------- Набор иконок v2 (анимированные) ----------
export function IconNews({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7 9h5M7 12.5h10M7 16h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="14.5" y="8.2" width="2.6" height="2.6" rx="0.6" fill="currentColor" />
    </svg>
  );
}

export function IconMail({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4.5 7.5L12 13l7.5-5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconUsers({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <circle cx="9" cy="8.5" r="3.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.5 19c.6-3 2.8-4.7 5.5-4.7s4.9 1.7 5.5 4.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M15.5 5.7a3.2 3.2 0 0 1 0 5.6M17 14.6c2 .6 3.2 2.1 3.6 4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconUserCheck({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <circle cx="10" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4 19.5c.7-3.4 3-5.3 6-5.3 1.5 0 2.8.4 3.9 1.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M15 17.5l2 2 3.5-3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconUser({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5 20c.8-3.6 3.4-5.5 7-5.5s6.2 1.9 7 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconCommunity({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="5" y="4" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 8h2M13 8h2M9 12h2M13 12h2M10.5 20v-3h3v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconPhoto({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="9" cy="10" r="1.6" fill="currentColor" />
      <path d="M5.5 17.5l4-4a1.5 1.5 0 0 1 2.1 0l5 5M14.5 15.5l1.4-1.4a1.5 1.5 0 0 1 2.1 0l2.5 2.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconTv({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="3.5" y="7" width="17" height="12.5" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.5 3.5L12 7l3.5-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.4 10.6v4.8l4.2-2.4-4.2-2.4Z" fill="currentColor" />
    </svg>
  );
}

export function IconClips({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="7" y="3" width="10" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10.9 10v4.6l4-2.3-4-2.3Z" fill="currentColor" />
      <path d="M11 18.4h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconBookmark({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M6.5 4.5h11V20l-5.5-3.4L6.5 20V4.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function IconNotes({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M14 3.5H6.5A1.5 1.5 0 0 0 5 5v14a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8.5L14 3.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M14 3.5v5h5M8.5 13.5h7M8.5 16.5h4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconDoc({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M7 3.5h6.5L18.5 8v11a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M13.5 3.5V8h5M8.5 12.5h7M8.5 16h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconGift({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="4.5" y="11" width="15" height="8.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.5 7.5h17V11h-17zM12 7.5v12" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7.5C12 5 10.6 3.5 9 3.5c-1.5 0-2.3 1.1-1.5 2.5.6 1 2.4 1.5 4.5 1.5Zm0 0c0-2.5 1.4-4 3-4 1.5 0 2.3 1.1 1.5 2.5-.6 1-2.4 1.5-4.5 1.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function IconGame({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="2.5" y="7.5" width="19" height="10" rx="5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7.5 10.5v4M5.5 12.5h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="11" r="1.1" fill="currentColor" />
      <circle cx="18.4" cy="13.6" r="1.1" fill="currentColor" />
    </svg>
  );
}

export function IconBell({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ai-ring ${className}`}>
      <path d="M12 4a5.5 5.5 0 0 0-5.5 5.5c0 3.8-1.3 5.2-1.9 6.2-.3.5 0 1.3.8 1.3h13.2c.8 0 1.1-.8.8-1.3-.6-1-1.9-2.4-1.9-6.2A5.5 5.5 0 0 0 12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M10 19.5a2.2 2.2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconBellOff({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M12 4a5.5 5.5 0 0 0-5.5 5.5c0 3.8-1.3 5.2-1.9 6.2-.3.5 0 1.3.8 1.3h13.2c.8 0 1.1-.8.8-1.3-.6-1-1.9-2.4-1.9-6.2A5.5 5.5 0 0 0 12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M10 19.5a2.2 2.2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M4.5 4l15 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconPin({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ai-wiggle ${className}`}>
      <path d="M15.2 3.8l5 5-1.4 1.4-1-.3-3.5 3.5-.5 4.4-8.6-8.6 4.4-.5 3.5-3.5-.3-1 1.4-1.4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9.3 14.7L4.5 19.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconSmile({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.7 9.9h.01M15.3 9.9h.01" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M8.4 14c.8 1.3 2 2 3.6 2s2.8-.7 3.6-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconAttach({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M8.5 12.5l6.2-6.2a3.3 3.3 0 0 1 4.7 4.7l-7.8 7.8a5.2 5.2 0 0 1-7.4-7.4L11.4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconMic({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ai-pulse ${className}`}>
      <rect x="9.2" y="3.5" width="5.6" height="10" rx="2.8" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6 11.5a6 6 0 0 0 12 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 17.5v3M9 20.5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconSend({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ai-fly ${className}`}>
      <path d="M4 11.5L20 4l-4.5 16-3.9-6.4L4 11.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M11.6 13.6L20 4" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function IconReply({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M9.5 7L4.5 12l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 12h9a6 6 0 0 1 6 6v1.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconForward({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M14.5 7l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19.5 12h-9a6 6 0 0 0-6 6v1.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconEdit({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M4 20h4L19 9l-4-4L4 16v4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M13.5 6.5l4 4" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function IconEye({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function IconCalendar({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconMoon({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M20 13.5A8.5 8.5 0 0 1 10.5 4 8.5 8.5 0 1 0 20 13.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function IconSun({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ai-spin ${className}`}>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconCake({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="4.5" y="11" width="15" height="8.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 11V8.2M12 6.6c.9-.9.9-2 0-3.1-.9 1.1-.9 2.2 0 3.1Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M4.5 14.5c1.3 1 2.5 1 3.8 0s2.5-1 3.7 0 2.5 1 3.7 0 2.5-1 3.8 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconPoll({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M5 19.5V12M12 19.5v-15M19 19.5v-8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function IconBack({ size = 16, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M11 5.5L4.5 12l6.5 6.5M4.5 12H20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconDoor({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M13.5 8V5.5A1.5 1.5 0 0 0 12 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H12a1.5 1.5 0 0 0 1.5-1.5V16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10 12h10M17 9l3 3-3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconCard({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6.5 14.5h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconApps({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="4" y="4" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <rect x="13" y="4" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <rect x="4" y="13" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <rect x="13" y="13" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function IconDesktop({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <rect x="3" y="4.5" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 20.5h6M12 16.5v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconStats({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M5 20v-6M12 20V5.5M19 20v-9.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function IconMegaphone({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M3.5 10.5v3A1.5 1.5 0 0 0 5 15h1.5l8.5 4.5v-15L6.5 9H5a1.5 1.5 0 0 0-1.5 1.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M18.5 9.5a4 4 0 0 1 0 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconWarn({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M12 4L2.8 19.5h18.4L12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 10v4.5M12 17.3h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconClock({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconShield({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M12 3.5l7 2.5v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6l7-2.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9 12l2 2 4-4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconChevronDown({ size = 20, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconMenu({ size = 18, className = '' }) {
  return (
    <svg {...base(size)} className={`ai ${className}`}>
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
