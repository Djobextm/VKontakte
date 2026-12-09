import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api';

// ---------- Текст песни как в VK: загрузка из LRCLIB, караоке по словам ----------
export default function LyricsPanel({ track, currentTime }) {
  const [data, setData] = useState({ loading: true, lyrics: null });
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setData({ loading: true, lyrics: null });
    setError(false);
    const q = new URLSearchParams({
      title: track.title || '',
      artist: track.artist || '',
      url: track.url || '',
    });
    api(`/audios/lyrics?${q}`)
      .then((r) => { if (alive) setData({ loading: false, lyrics: r.lyrics }); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [track.title, track.artist, track.url]);

  const lyrics = data.lyrics;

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

  if (data.loading) {
    return (
      <div className="lyrics lyrics--loading">
        {[92, 74, 84, 60, 88, 70].map((w, i) => (
          <div key={i} className="lyrics__skeleton" style={{ width: w + '%' }} />
        ))}
      </div>
    );
  }

  if (error || !lyrics || !lyrics.length) {
    return <div className="lyrics lyrics--empty">Текст песни не найден</div>;
  }

  return (
    <div className="lyrics">
      {lyrics.map((line, i) => {
        const dist = Math.abs(i - activeLine);
        const state = i === activeLine ? 'active' : i < activeLine ? 'done' : 'next';
        return (
          <div
            key={i}
            ref={i === activeLine ? activeRef : null}
            className={`lyrics__line lyrics__line--${state}${dist > 3 ? ' lyrics__line--far' : ''}`}
          >
            {line.words.map((w, j) => (
              <span
                key={j}
                className={
                  'lyx-word' +
                  (i === activeLine && j === activeWord ? ' lyx-word--active' : '') +
                  (i === activeLine && j < activeWord ? ' lyx-word--passed' : '')
                }
              >
                {w.w}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
