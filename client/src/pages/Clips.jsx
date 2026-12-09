import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { IconHeart, IconEye } from '../components/icons';

export default function Clips() {
  const [videos, setVideos] = useState([]);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');

  const load = () => api('/videos').then((all) => setVideos(all.filter((v) => v.kind === 'clip'))).catch(() => {});
  useEffect(() => { load(); }, []);

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;
    const fd = new FormData();
    fd.append('video', file);
    fd.append('title', title || 'Клип');
    fd.append('kind', 'clip');
    await fetch('/api/videos', {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('svyaz_token')}` },
      body: fd,
    });
    setFile(null); setTitle('');
    load();
  };

  const like = async (v) => {
    const r = await api(`/videos/${v.id}/like`, { method: 'POST' });
    setVideos((prev) => prev.map((x) => (x.id === v.id ? { ...x, liked: r.liked, likesCount: r.likesCount } : x)));
  };

  const onView = async (v) => {
    const r = await api(`/videos/${v.id}/view`, { method: 'POST' });
    setVideos((prev) => prev.map((x) => (x.id === v.id ? { ...x, views: r.views } : x)));
  };

  return (
    <div className="content">
      <div className="card">
        <div className="card__header">Записать клип (вертикальное видео до 60 сек)</div>
        <form className="card__body row" onSubmit={upload} style={{ flexWrap: 'wrap' }}>
          <input placeholder="Описание" value={title} onChange={(e) => setTitle(e.target.value)} style={{ flex: 1, border: '1px solid var(--divider)', borderRadius: 8, padding: '8px 12px', background: 'var(--card)', color: 'var(--text)' }} />
          <input type="file" accept="video/*" capture="user" onChange={(e) => setFile(e.target.files[0])} />
          <button className="btn" disabled={!file}>Опубликовать</button>
        </form>
      </div>

      <div className="stories-row">
        {videos.map((v) => (
          <div key={v.id} className="story-thumb" style={{ width: 220 }}>
            <video
              src={v.url}
              controls
              preload="metadata"
              onPlay={() => { if (!v._viewed) { v._viewed = true; onView(v); } }}
            />
            <div style={{ position: 'absolute', left: 8, bottom: 8, color: '#fff', fontSize: 12, textShadow: '0 1px 3px #000', zIndex: 5 }}>
              {v.title}
            </div>
            <div style={{ position: 'absolute', left: 8, top: 8, zIndex: 5 }}>
              <button className="post__action" style={{ background: 'rgba(0,0,0,.5)', color: '#fff', borderRadius: 8 }} onClick={() => like(v)}>
                <IconHeart liked={v.liked} /> {v.likesCount} · <IconEye size={13} /> {v.views || 0}
              </button>
            </div>
          </div>
        ))}
      </div>
      {videos.length === 0 && <div className="card empty">Клипов пока нет</div>}
    </div>
  );
}
