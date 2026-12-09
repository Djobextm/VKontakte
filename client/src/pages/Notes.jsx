import React, { useEffect, useState } from 'react';
import { api, timeAgo } from '../api';
import { useApp } from '../App';

export default function Notes() {
  const { me } = useApp();
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);

  const load = () => api('/notes').then(setNotes);
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      await api(`/notes/${editing}`, { method: 'PUT', body: { title, text } });
      setEditing(null);
    } else {
      await api('/notes', { method: 'POST', body: { title, text } });
    }
    setTitle(''); setText('');
    load();
  };

  const edit = (n) => { setEditing(n.id); setTitle(n.title); setText(n.text); };

  return (
    <div className="content">
      <div className="card">
        <div className="card__header">{editing ? 'Редактировать заметку' : 'Новая заметка'}</div>
        <form className="card__body form" onSubmit={submit}>
          <input placeholder="Заголовок" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <textarea placeholder="Текст заметки…" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="row">
            <button className="btn">{editing ? 'Сохранить' : 'Добавить'}</button>
            {editing && <button type="button" className="btn btn--secondary" onClick={() => { setEditing(null); setTitle(''); setText(''); }}>Отмена</button>}
          </div>
        </form>
      </div>

      {notes.map((n) => (
        <div className="card" key={n.id}>
          <div className="note-card" style={{ margin: '12px 16px' }}>
            <h4>{n.title}</h4>
            <div style={{ whiteSpace: 'pre-wrap' }}>{n.text}</div>
            <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{timeAgo(n.createdAt)}</div>
          </div>
          {n.author?.id === me.id && (
            <div className="row" style={{ padding: '0 16px 12px', gap: 6 }}>
              <button className="btn btn--secondary btn--sm" onClick={() => edit(n)}>Изменить</button>
              <button className="btn btn--secondary btn--sm" onClick={async () => { if (confirm('Удалить заметку?')) { await api(`/notes/${n.id}`, { method: 'DELETE' }); load(); } }}>Удалить</button>
            </div>
          )}
        </div>
      ))}
      {notes.length === 0 && <div className="card empty">Заметок пока нет</div>}
    </div>
  );
}
