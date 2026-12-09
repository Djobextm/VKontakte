import { useEffect, useMemo, useRef } from 'react';

// ---------- Текст песни с посинхронной подсветкой по словам ----------
export default function LyricsPanel({ lyrics, currentTime }) {
  const activeLine = useMemo(() => {
    if (!lyrics || !lyrics.length) return -1;
    let idx = -1;
    lyrics.forEach((l, i) => {
      if (currentTime + 0.05 >= l.time) idx = i;
    });
    return idx;
  }, [lyrics, currentTime]);

  const activeWord = useMemo(() => {
    if (activeLine < 0) return -1;
    const words = lyrics[activeLine].words;
    let idx = -1;
    words.forEach((w, i) => {
      if (currentTime + 0.05 >= w.t) idx = i;
    });
    return idx;
  }, [lyrics, activeLine, currentTime]);

  const activeRef = useRef(null);
  useEffect(() => {
    if (activeRef.current) {
      activeRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [activeLine]);

  if (!lyrics || !lyrics.length) {
    return <div className="lyrics lyrics--empty">Для этого трека нет текста</div>;
  }

  return (
    <div className="lyrics">
      {lyrics.map((line, i) => (
        <div
          key={i}
          ref={i === activeLine ? activeRef : null}
          className={
            'lyrics__line' +
            (i === activeLine ? ' lyrics__line--active' : '') +
            (i < activeLine ? ' lyrics__line--done' : '')
          }
        >
          {line.words.map((w, j) => (
            <span
              key={j}
              className={
                'lyx-word' +
                (i === activeLine && j === activeWord ? ' lyx-word--active' : '') +
                (i === activeLine && j < activeWord ? ' lyx-word--done' : '')
              }
            >
              {w.w}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
