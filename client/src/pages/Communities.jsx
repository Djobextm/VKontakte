import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import Avatar from '../components/Avatar';
import { IconCalendar } from '../components/icons';

export default function Communities() {
  const [mine, setMine] = useState([]);
  const [all, setAll] = useState([]);
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'group', description: '', eventDate: '', eventPlace: '' });
  const navigate = useNavigate();

  const load = async () => {
    setMine(await api('/communities/mine'));
    setAll(await api(`/communities?q=${encodeURIComponent(q)}`));
  };

  useEffect(() => { load(); }, [q]);

  const create = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    const c = await fetch('/api/communities', {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('svyaz_token')}` },
      body: fd,
    }).then((r) => r.json());
    setCreating(false);
    navigate(`/community/${c.id}`);
  };

  const join = async (id) => { await api(`/communities/${id}/join`); load(); };
  const leave = async (id) => { await api(`/communities/${id}/leave`); load(); };

  const typeLabel = { group: 'Группа', page: 'Публичная страница', event: 'Событие' };

  const CommunityRow = ({ c }) => (
    <div className="row" style={{ padding: '10px 16px', borderBottom: '1px solid var(--divider)' }}>
      <Link to={`/community/${c.id}`} style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--text)', flex: 1 }}>
        <Avatar user={{ avatar: c.avatar, fullName: c.name }} size={48} isCommunity />
        <div>
          <div style={{ fontWeight: 600 }}>{c.name}</div>
          <div className="muted" style={{ fontSize: 13 }}>{typeLabel[c.type]} · {c.membersCount} участников</div>
          {c.type === 'event' && c.eventDate && <div className="muted" style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 5 }}><IconCalendar size={13} /> {c.eventDate}{c.eventPlace ? ` · ${c.eventPlace}` : ''}</div>}
        </div>
      </Link>
      {c.isMember ? (
        <button className="btn btn--secondary btn--sm" onClick={() => leave(c.id)}>Вы участник · выйти</button>
      ) : (
        <button className="btn btn--sm" onClick={() => join(c.id)}>Подписаться</button>
      )}
    </div>
  );

  return (
    <div className="content">
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input className="header__search" style={{ flex: 1 }} placeholder="Поиск сообществ" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn" onClick={() => setCreating(true)}>Создать сообщество</button>
      </div>

      <div className="card">
        <div className="card__header">Мои сообщества <span className="muted">{mine.length}</span></div>
        {mine.map((c) => <CommunityRow key={c.id} c={c} />)}
        {mine.length === 0 && <div className="card__body muted">Вы ещё не вступили ни в одно сообщество</div>}
      </div>

      <div className="card">
        <div className="card__header">Все сообщества</div>
        {all.map((c) => <CommunityRow key={c.id} c={c} />)}
        {all.length === 0 && <div className="card__body muted">Ничего не найдено</div>}
      </div>

      {creating && (
        <div className="story-viewer" style={{ background: 'rgba(0,0,0,.4)' }} onClick={() => setCreating(false)}>
          <form className="card form" style={{ width: 420 }} onClick={(e) => e.stopPropagation()} onSubmit={create}>
            <h3>Создание сообщества</h3>
            <input placeholder="Название" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--divider)' }}>
              <option value="group">Группа (по интересам)</option>
              <option value="page">Публичная страница</option>
              <option value="event">Событие</option>
            </select>
            <textarea placeholder="Описание" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            {form.type === 'event' && (
              <>
                <input placeholder="Дата события (напр. 01.01.2030)" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} />
                <input placeholder="Место события" value={form.eventPlace} onChange={(e) => setForm({ ...form, eventPlace: e.target.value })} />
              </>
            )}
            <label className="upload-btn">
              Аватар: <input type="file" accept="image/*" onChange={(e) => setForm({ ...form, avatarFile: e.target.files[0] })} />
            </label>
            <div className="row">
              <button className="btn" type="submit">Создать</button>
              <button className="btn btn--secondary" type="button" onClick={() => setCreating(false)}>Отмена</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
