import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import Avatar from '../components/Avatar';
import Verified from '../components/Verified';
import { IconCalendar, IconPlus } from '../components/icons';

// ---------- Сообщества (список как в VK) ----------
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
    <div className="comm-row">
      <Link to={`/community/${c.id}`} className="comm-row__link">
        <Avatar user={{ avatar: c.avatar, fullName: c.name }} size={48} isCommunity />
        <div className="comm-row__info">
          <div className="comm-row__name">
            {c.name}
            {c.verified && <Verified size={14} />}
          </div>
          <div className="comm-row__sub">{typeLabel[c.type]} · {c.membersCount} участников</div>
          {c.type === 'event' && c.eventDate && (
            <div className="comm-row__event">
              <IconCalendar size={13} /> {c.eventDate}{c.eventPlace ? ` · ${c.eventPlace}` : ''}
            </div>
          )}
        </div>
      </Link>
      {c.isMember ? (
        <button className="btn btn--secondary btn--sm comm-row__act" onClick={() => leave(c.id)}>Вы участник</button>
      ) : (
        <button className="btn btn--sm comm-row__act" onClick={() => join(c.id)}>Подписаться</button>
      )}
    </div>
  );

  return (
    <div className="content">
      <div className="comm-head">
        <div>
          <h2>Сообщества</h2>
          <div className="comm-head__sub">{all.length} доступных · {mine.length} ваших</div>
        </div>
        <button className="btn comm-head__create" onClick={() => setCreating(true)}>
          <IconPlus size={16} /> Создать
        </button>
      </div>

      <div className="comm-search-wrap">
        <svg className="comm-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none">
          <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2" />
          <path d="M15.5 15.5L20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          className="comm-search"
          placeholder="Поиск сообществ"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="card">
        <div className="card__header">Мои сообщества <span className="comm-count">{mine.length}</span></div>
        {mine.map((c) => <CommunityRow key={c.id} c={c} />)}
        {mine.length === 0 && <div className="card__body muted comm-empty">Вы ещё не вступили ни в одно сообщество</div>}
      </div>

      <div className="card">
        <div className="card__header">Все сообщества <span className="comm-count">{all.length}</span></div>
        {all.map((c) => <CommunityRow key={c.id} c={c} />)}
        {all.length === 0 && <div className="card__body muted comm-empty">Ничего не найдено</div>}
      </div>

      {creating && (
        <div className="modal-overlay" onClick={() => setCreating(false)}>
          <form className="modal form" onClick={(e) => e.stopPropagation()} onSubmit={create}>
            <div className="modal__head">
              <b>Создание сообщества</b>
              <button type="button" className="modal__close" onClick={() => setCreating(false)}>✕</button>
            </div>
            <input placeholder="Название" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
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
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn" type="submit">Создать</button>
              <button className="btn btn--secondary" type="button" onClick={() => setCreating(false)}>Отмена</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
