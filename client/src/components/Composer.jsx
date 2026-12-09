import React, { useState } from 'react';
import { useApp } from '../App';
import { IconPhoto } from './icons';

export default function Composer({ onPost, ownerId, ownerType, placeholder = 'Что у вас нового?' }) {
  const { me } = useApp();
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim() && files.length === 0) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('text', text);
      if (ownerId) {
        fd.append('ownerType', ownerType || 'user');
        fd.append('ownerId', ownerId);
      }
      files.forEach((f) => fd.append('attachments', f));
      const post = await fetch('/api/posts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('svyaz_token')}` },
        body: fd,
      }).then((r) => r.json());
      if (post.error) throw new Error(post.error);
      setText('');
      setFiles([]);
      onPost?.(post);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit}>
      <div className="composer">
        <div className="avatar avatar--placeholder" style={{ width: 40, height: 40, fontSize: 15 }}>
          {me.fullName.slice(0, 1)}
        </div>
        <textarea
          placeholder={placeholder}
          value={text}
          rows={1}
          onChange={(e) => setText(e.target.value)}
          style={{ height: 'auto' }}
          onInput={(e) => {
            e.target.style.height = 'auto';
            e.target.style.height = e.target.scrollHeight + 'px';
          }}
        />
      </div>
      <div className="composer__tools">
        <label className="upload-btn btn btn--secondary btn--sm" style={{ cursor: 'pointer' }}>
          <IconPhoto size={16} /> Фото/видео
          <input type="file" multiple accept="image/*,video/*" hidden onChange={(e) => setFiles([...e.target.files])} />
        </label>
        {files.length > 0 && <span className="muted">Прикреплено: {files.length}</span>}
        <span className="spacer" />
        <button className="btn btn--sm" type="submit" disabled={busy || (!text.trim() && files.length === 0)}>
          Опубликовать
        </button>
      </div>
    </form>
  );
}
