import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { useApp } from '../App';

export default function Photos() {
  const { type = 'user', id } = useParams();
  const { me } = useApp();
  const ownerId = Number(id || me.id);
  const [data, setData] = useState({ albums: [], photos: [] });
  const [viewer, setViewer] = useState(null);
  const fileRef = useRef(null);
  const isMine = type === 'user' && ownerId === me.id;

  const load = () => api(`/photos/${type}/${ownerId}`).then(setData);

  useEffect(() => { load(); }, [type, id]);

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

  return (
    <div className="content">
      <div className="card">
        <div className="card__header">
          Фотографии <span className="muted">{data.photos.length}</span>
          {isMine && (
            <label className="btn btn--sm" style={{ cursor: 'pointer' }}>
              Загрузить
              <input ref={fileRef} type="file" multiple accept="image/*" hidden onChange={upload} />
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
          <img src={viewer.url} alt="" />
        </div>
      )}
    </div>
  );
}
