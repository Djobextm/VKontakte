import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, timeAgo } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';
import Verified from '../components/Verified';

export default function Admin() {
  const { me } = useApp();
  const [tab, setTab] = useState('stats');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  const loadAll = async (query = '') => {
    try {
      const [s, u, p, c, com] = await Promise.all([
        api('/admin/stats'),
        api(`/admin/users${query ? `?q=${encodeURIComponent(query)}` : ''}`),
        api('/admin/posts'),
        api('/admin/comments'),
        api('/communities'),
      ]);
      setStats(s);
      setUsers(u);
      setPosts(p);
      setComments(c);
      setCommunities(com);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const action = async (fn) => {
    try {
      await fn();
      await loadAll(q);
    } catch (e) {
      setError(e.message);
    }
  };

  if (error && !stats) return <div className="page"><div className="card" style={{ padding: 20 }}>⚠️ {error}</div></div>;

  return (
    <div className="page admin-page">
      <div className="admin-tabs">
        {[
          ['stats', '📊 Статистика'],
          ['users', '👥 Пользователи'],
          ['content', '📝 Контент'],
          ['communities', '🏛 Сообщества'],
        ].map(([id, label]) => (
          <button key={id} className={tab === id ? 'admin-tab active' : 'admin-tab'} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {error && <div className="error-text">{error}</div>}

      {tab === 'stats' && stats && (
        <div className="admin-stats">
          {[
            ['Пользователей', stats.users, '👤'],
            ['Онлайн', stats.online, '🟢'],
            ['Записей', stats.posts, '📝'],
            ['Комментариев', stats.comments, '💬'],
            ['Сообщений', stats.messages, '✉️'],
            ['Сообществ', stats.communities, '🏛'],
            ['Фотографий', stats.photos, '📷'],
            ['Аудиозаписей', stats.audios, '🎵'],
            ['Видео', stats.videos, '🎬'],
            ['Историй', stats.stories, '📸'],
            ['Документов', stats.docs, '📄'],
            ['Заметок', stats.notes, '🗒'],
            ['Подарков отправлено', stats.gifts, '🎁'],
            ['Подтверждённых страниц', stats.verifiedUsers, '✅'],
            ['Заблокированных', stats.blockedUsers, '⛔'],
          ].map(([label, value, icon]) => (
            <div className="admin-stat" key={label}>
              <span className="admin-stat__icon">{icon}</span>
              <b>{value}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="card admin-users">
          <form className="admin-search" onSubmit={(e) => { e.preventDefault(); loadAll(q); }}>
            <input placeholder="Поиск по имени или email" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn">Найти</button>
          </form>
          {users.map((u) => (
            <div className="member-row" key={u.id}>
              <Avatar user={u} size={44} />
              <div className="member-row__info">
                <Link to={`/profile/${u.id}`} className="member-row__name">
                  {u.fullName}{u.verified && <Verified size={14} />}
                </Link>
                <span className="muted">{u.email} · {u.posts} запис. {u.isBlocked ? '· ЗАБЛОКИРОВАН' : ''}</span>
              </div>
              <div className="member-row__actions">
                <select value={u.role} onChange={(e) => action(() => api(`/admin/users/${u.id}/role`, { method: 'POST', body: { role: e.target.value } }))} disabled={u.id === me.id}>
                  <option value="user">Пользователь</option>
                  <option value="admin">Администратор</option>
                </select>
                <button className="btn btn-secondary" onClick={() => action(() => api(`/admin/users/${u.id}/verify`, { method: 'POST', body: { verified: !u.verified } }))}>
                  {u.verified ? 'Снять галочку' : '✅ Подтвердить'}
                </button>
                <button className="btn btn-secondary admin-danger" disabled={u.id === me.id} onClick={() => action(() => api(`/admin/users/${u.id}/block`, { method: 'POST', body: { blocked: !u.isBlocked } }))}>
                  {u.isBlocked ? 'Разблокировать' : 'Заблокировать'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'content' && (
        <>
          <div className="card" style={{ padding: 16, marginBottom: 12 }}>
            <h3 style={{ marginBottom: 10 }}>Последние записи</h3>
            {posts.map((p) => (
              <div className="admin-post" key={p.id}>
                <div className="admin-post__text">
                  <b>{p.author?.fullName || '—'}</b>
                  <span>{(p.text || '').slice(0, 120) || '(без текста)'}</span>
                </div>
                <span className="muted">{timeAgo(p.createdAt)}</span>
                <button className="btn btn-secondary admin-danger" onClick={() => action(() => api(`/admin/posts/${p.id}`, { method: 'DELETE' }))}>Удалить</button>
              </div>
            ))}
          </div>
          <div className="card" style={{ padding: 16 }}>
            <h3 style={{ marginBottom: 10 }}>Последние комментарии</h3>
            {comments.map((c) => (
              <div className="admin-post" key={c.id}>
                <div className="admin-post__text">
                  <b>{c.author?.fullName || '—'}</b>
                  <span>{(c.text || '').slice(0, 120)}</span>
                </div>
                <span className="muted">{timeAgo(c.createdAt)}</span>
                <button className="btn btn-secondary admin-danger" onClick={() => action(() => api(`/admin/comments/${c.id}`, { method: 'DELETE' }))}>Удалить</button>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'communities' && (
        <div className="card" style={{ padding: 16 }}>
          {communities.map((c) => (
            <div className="member-row" key={c.id}>
              <Avatar user={c} size={44} isCommunity />
              <div className="member-row__info">
                <Link to={`/community/${c.id}`} className="member-row__name">
                  {c.name}{c.verified && <Verified size={14} />}
                </Link>
                <span className="muted">{c.membersCount} участников · {c.type}</span>
              </div>
              <div className="member-row__actions">
                <button className="btn btn-secondary" onClick={() => action(() => api(`/admin/communities/${c.id}/verify`, { method: 'POST', body: { verified: !c.verified } }))}>
                  {c.verified ? 'Снять галочку' : '✅ Подтвердить'}
                </button>
                <button className="btn btn-secondary admin-danger" onClick={() => action(() => api(`/admin/communities/${c.id}`, { method: 'DELETE' }))}>Удалить</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
