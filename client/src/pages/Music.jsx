import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useApp } from '../App';

export default function Music() {
  const { me } = useApp();
  const [tracks, setTracks] = useState([]);
  const [current, setCurrent] = useState(null);
  const [progress, setProgress] = useState(0);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [file, setFile] = useState(null);
  const [tab, setTab] = useState('all');
  const audioRef = useRef(null);

  const load = () => api('/audios').then(setTracks);
  useEffect(() => { load(); }, []);

  const shown = tracks.filter((t) => (tab === 'mine' ? t.addedBy === me.id : tab === 'liked' ? t.liked : true));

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

  const like = async (t) => {
    const r = await api(`/audios/${t.id}/like`, { method: 'POST' });
    setTracks((prev) => prev.map((x) => (x.id === t.id ? { ...x, liked: r.liked, likesCount: r.likesCount } : x)));
  };

  const addToMine = async (t) => {
    await api(`/audios/${t.id}/add`, { method: 'POST' });
    alert('Добавлено в вашу музыку');
    load();
  };

  const removeFromMine = async (t) => {
    if (!confirm('Удалить из ваших аудиозаписей?')) return;
    await api(`/audios/${t.id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="content">
      <audio ref={audioRef} onTimeUpdate={(e) => setProgress((e.target.currentTime / (e.target.duration || 1)) * 100)} />
      <div className="card">
        <div className="card__header">Загрузить аудиозапись</div>
        <form className="card__body row" onSubmit={upload} style={{ flexWrap: 'wrap' }}>
          <input placeholder="Название" value={title} onChange={(e) => setTitle(e.target.value)} style={{ flex: 1, border: '1px solid var(--divider)', borderRadius: 8, padding: '8px 12px', background: 'var(--card)', color: 'var(--text)' }} />
          <input placeholder="Исполнитель" value={artist} onChange={(e) => setArtist(e.target.value)} style={{ flex: 1, border: '1px solid var(--divider)', borderRadius: 8, padding: '8px 12px', background: 'var(--card)', color: 'var(--text)' }} />
          <input type="file" accept="audio/*" onChange={(e) => setFile(e.target.files[0])} />
          <button className="btn" disabled={!file}>Загрузить</button>
        </form>
      </div>

      <div className="tabs">
        <button className={`tab${tab === 'all' ? ' active' : ''}`} onClick={() => setTab('all')}>Все · {tracks.length}</button>
        <button className={`tab${tab === 'mine' ? ' active' : ''}`} onClick={() => setTab('mine')}>Мои · {tracks.filter((t) => t.addedBy === me.id).length}</button>
        <button className={`tab${tab === 'liked' ? ' active' : ''}`} onClick={() => setTab('liked')}>Понравившиеся · {tracks.filter((t) => t.liked).length}</button>
      </div>

      <div className="card">
        <div className="card__header">Аудиозаписи <span className="muted">{shown.length}</span></div>
        {shown.map((t) => (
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
            <button className={`audio-like${t.liked ? " liked" : ""}`} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: t.liked ? 'var(--danger)' : 'var(--text-secondary)' }} onClick={() => like(t)} title="Нравится">
              {t.liked ? '❤️' : '🤍'} {t.likesCount}
            </button>
            {t.addedBy !== me.id && (
              <button style={{ border: 'none', background: 'transparent', cursor: 'pointer' }} onClick={() => addToMine(t)} title="Добавить к себе">➕</button>
            )}
            {t.addedBy === me.id && (
              <button style={{ border: 'none', background: 'transparent', cursor: 'pointer' }} onClick={() => removeFromMine(t)} title="Удалить">🗑</button>
            )}
            <span className="muted" style={{ fontSize: 12 }}>загрузил(а): {t.author?.fullName}</span>
          </div>
        ))}
        {shown.length === 0 && <div className="empty">Аудиозаписей пока нет</div>}
      </div>
    </div>
  );
}
