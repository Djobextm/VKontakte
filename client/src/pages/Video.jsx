import React, { useEffect, useState } from 'react';
import { api } from '../api';

export default function Video() {
  const [videos, setVideos] = useState([]);
  const [playing, setPlaying] = useState(null);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);

  const load = () => api('/videos').then(setVideos);
  useEffect(() => { load(); }, []);

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;
    const fd = new FormData();
    fd.append('video', file);
    fd.append('title', title);
    fd.append('kind', 'video');
    await fetch('/api/videos', {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('svyaz_token')}` },
      body: fd,
    });
    setTitle(''); setFile(null);
    load();
  };

  return (
    <div className="content">
      <div className="card">
        <div className="card__header">Загрузить видео</div>
        <form className="card__body row" onSubmit={upload} style={{ flexWrap: 'wrap' }}>
          <input placeholder="Название" value={title} onChange={(e) => setTitle(e.target.value)} style={{ flex: 1, border: '1px solid var(--divider)', borderRadius: 8, padding: '8px 12px' }} />
          <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files[0])} />
          <button className="btn" disabled={!file}>Загрузить</button>
        </form>
      </div>

      <div className="photo-grid">
        {videos.map((v) => (
          <div key={v.id} className="card" style={{ margin: 0, overflow: 'hidden' }}>
            <video src={v.url} controls preload="metadata" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover' }} />
            <div style={{ padding: '8px 12px' }}>
              <div style={{ fontWeight: 600 }}>{v.title}</div>
              <div className="muted" style={{ fontSize: 12.5 }}>автор: {v.author?.fullName}</div>
            </div>
          </div>
        ))}
      </div>
      {videos.length === 0 && <div className="card empty">Видео пока нет</div>}
    </div>
  );
}
