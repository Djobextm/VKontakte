import React, { useEffect, useRef, useState } from 'react';
import { api, timeAgo } from '../api';

export default function Music() {
  const [tracks, setTracks] = useState([]);
  const [current, setCurrent] = useState(null);
  const [progress, setProgress] = useState(0);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [file, setFile] = useState(null);
  const audioRef = useRef(null);

  const load = () => api('/audios').then(setTracks);
  useEffect(() => { load(); }, []);

  const play = (t) => {
    if (current?.id === t.id) {
      audioRef.current.paused ? audioRef.current.play() : audioRef.current.pause();
      return;
    }
    setCurrent(t);
    setTimeout(() => {
      audioRef.current.src = t.url;
      audioRef.current.play().catch(() => {});
    }, 0);
  };

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;
    const fd = new FormData();
    fd.append('audio', file);
    fd.append('title', title);
    fd.append('artist', artist);
    await fetch('/api/audios', {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('svyaz_token')}` },
      body: fd,
    });
    setTitle(''); setArtist(''); setFile(null);
    load();
  };

  return (
    <div className="content">
      <audio ref={audioRef} onTimeUpdate={(e) => setProgress((e.target.currentTime / (e.target.duration || 1)) * 100)} />
      <div className="card">
        <div className="card__header">Загрузить аудиозапись</div>
        <form className="card__body row" onSubmit={upload} style={{ flexWrap: 'wrap' }}>
          <input placeholder="Название" value={title} onChange={(e) => setTitle(e.target.value)} style={{ flex: 1, border: '1px solid var(--divider)', borderRadius: 8, padding: '8px 12px' }} />
          <input placeholder="Исполнитель" value={artist} onChange={(e) => setArtist(e.target.value)} style={{ flex: 1, border: '1px solid var(--divider)', borderRadius: 8, padding: '8px 12px' }} />
          <input type="file" accept="audio/*" onChange={(e) => setFile(e.target.files[0])} />
          <button className="btn" disabled={!file}>Загрузить</button>
        </form>
      </div>

      <div className="card">
        <div className="card__header">Моя музыка <span className="muted">{tracks.length}</span></div>
        {tracks.map((t) => (
          <div key={t.id} className={`audio-row${current?.id === t.id ? ' playing' : ''}`}>
            <button className="audio-row__play" onClick={() => play(t)}>{current?.id === t.id && audioRef.current && !audioRef.current.paused ? '⏸' : '▶'}</button>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{t.title}</div>
              <div className="muted" style={{ fontSize: 13 }}>{t.artist}</div>
              {current?.id === t.id && (
                <div className="audio-row__bar" style={{ marginTop: 6 }}>
                  <div style={{ width: `${progress}%` }} />
                </div>
              )}
            </div>
            <span className="muted" style={{ fontSize: 12 }}>загрузил(а): {t.author?.fullName}</span>
          </div>
        ))}
        {tracks.length === 0 && <div className="empty">Аудиозаписей пока нет</div>}
      </div>
    </div>
  );
}
