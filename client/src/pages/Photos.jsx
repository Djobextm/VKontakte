import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconHeart, IconComment, IconTrash, IconSend } from '../components/icons';
import { api, timeAgo } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';

export default function Photos() {
  const { type = 'user', id } = useParams();
  const { me } = useApp();
  const ownerId = Number(id || me.id);
  const [data, setData] = useState({ albums: [], photos: [] });
  const [viewer, setViewer] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const isMine = type === 'user' && ownerId === me.id;

  const load = () => api(`/photos/${type}/${ownerId}`).then(setData);

  useEffect(() => { load(); }, [type, id]);

  useEffect(() => {
    if (viewer) {
      api(`/photos/${viewer.id}/comments`).then(setComments).catch(() => {});
    }
  }, [viewer]);

  const upload = async (e) => {
    const fd = new FormData();
    [...e.target.files].forEach((f) => fd.append('photos', f));
    await fetch(`/api/photos/${type}/${ownerId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('svyaz_token')}` },
      body: fd,
    });
    load();
  };

  const like = async () => {
    const r = await api(`/photos/${viewer.id}/like`, { method: 'POST' });
    setViewer({ ...viewer, liked: r.liked, likesCount: r.likesCount });
    load();
  };

  const addComment = async () => {
    if (!commentText.trim()) return;
    const c = await api(`/photos/${viewer.id}/comments`, { method: 'POST', body: { text: commentText } });
    setComments((prev) => [...prev, c]);
    setCommentText('');
    load();
  };

  const removePhoto = async () => {
    if (!confirm('Удалить фото?')) return;
    await api(`/photos/${viewer.id}`, { method: 'DELETE' });
    setViewer(null);
    load();
  };

  return (
    <div className="content">
      <div className="card">
        <div className="card__header">
          Фотографии <span className="muted">{data.photos.length}</span>
          {isMine && (
            <label className="btn btn--sm" style={{ cursor: 'pointer' }}>
              Загрузить
              <input type="file" multiple accept="image/*" hidden onChange={upload} />
            </label>
          )}
        </div>
        <div className="card__body">
          {data.photos.length === 0 ? (
            <div className="muted" style={{ textAlign: 'center', padding: 24 }}>Фотографий пока нет</div>
          ) : (
            <div className="photo-grid">
              {data.photos.map((p) => (
                <img key={p.id} src={p.url} alt="" onClick={() => setViewer(p)} />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card__header">Альбомы <span className="muted">{data.albums.length}</span></div>
        <div className="card__body muted">Загруженные фотографии отображаются единой галереей</div>
      </div>

      {viewer && (
        <div className="story-viewer" onClick={() => setViewer(null)}>
          <button className="story-viewer__close" onClick={() => setViewer(null)}>×</button>
          <div className="photo-viewer-wrap" onClick={(e) => e.stopPropagation()}>
            <img src={viewer.url} alt="" style={{ maxHeight: '90vh', maxWidth: '100%' }} />
            <div className="photo-viewer-bar">
              <button onClick={like}><IconHeart liked={viewer.liked} /> {viewer.likesCount}</button>
              <button style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><IconComment size={15} /> {comments.length}</button>
              {isMine && <button onClick={removePhoto} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><IconTrash size={14} /> Удалить</button>}
            </div>
            <div className="photo-comments">
              <div className="card__header" style={{ padding: '0 0 8px' }}>Комментарии</div>
              {comments.map((c) => (
                <div className="row" key={c.id} style={{ alignItems: 'flex-start', marginBottom: 8 }}>
                  <Avatar user={c.author} size={28} />
                  <div>
                    <strong style={{ fontSize: 13 }}>{c.author.fullName}</strong>
                    <div style={{ fontSize: 13.5 }}>{c.text}</div>
                    <span className="muted" style={{ fontSize: 11.5 }}>{timeAgo(c.createdAt)}</span>
                  </div>
                </div>
              ))}
              {comments.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Комментариев пока нет</div>}
              <div className="row" style={{ marginTop: 10 }}>
                <input
                  style={{ flex: 1, border: '1px solid var(--divider)', borderRadius: 8, padding: '6px 10px', background: 'var(--card)', color: 'var(--text)' }}
                  placeholder="Ваш комментарий…"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addComment()}
                />
                <button className="btn btn--sm" onClick={addComment}><IconSend size={14} /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
