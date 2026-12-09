import React, { useEffect, useState } from 'react';
import { api, timeAgo } from '../api';
import { IconPhoto, IconTv, IconNote, IconDoc } from '../components/icons';

const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} МБ` : `${Math.max(1, Math.round(b / 1024))} КБ`);
const iconFor = (mime) => (mime?.startsWith('image') ? IconPhoto : mime?.startsWith('video') ? IconTv : mime?.startsWith('audio') ? IconNote : IconDoc);

export default function Docs() {
  const [docs, setDocs] = useState([]);
  const load = () => api('/docs').then(setDocs);
  useEffect(() => { load(); }, []);

  const upload = async (e) => {
    const fd = new FormData();
    fd.append('doc', e.target.files[0]);
    await fetch('/api/docs', {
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
          Документы <span className="muted">{docs.length}</span>
          <label className="btn btn--sm" style={{ cursor: 'pointer' }}>
            Загрузить
            <input type="file" hidden onChange={upload} />
          </label>
        </div>
        {docs.map((d) => (
          <div className="doc-row" key={d.id}>
            <span className="doc-icon" style={{ display: "inline-flex" }}>{React.createElement(iconFor(d.mime), { size: 18 })}</span>
            <div style={{ flex: 1 }}>
              <a href={d.url} target="_blank" rel="noreferrer" style={{ fontWeight: 500 }}>{d.title}</a>
              <div className="doc-size">{fmtSize(d.size)} · {timeAgo(d.createdAt)}</div>
            </div>
            <button className="btn btn--secondary btn--sm" onClick={async () => { if (confirm('Удалить документ?')) { await api(`/docs/${d.id}`, { method: 'DELETE' }); load(); } }}>Удалить</button>
          </div>
        ))}
        {docs.length === 0 && <div className="card__body muted">Документов пока нет</div>}
      </div>
    </div>
  );
}
