import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, timeAgo } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';
import Verified from '../components/Verified';

const BAN_TERMS = [
  ['1', '1 день'],
  ['7', '7 дней'],
  ['30', '30 дней'],
  ['0', 'Навсегда'],
];

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <b>{title}</b>
          <button className="modal__close" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function Admin() {
  const { me } = useApp();
  const isDev = !!me.isAdmin;
  const [tab, setTab] = useState(isDev ? 'stats' : 'reports');
  const [theme, setTheme] = useState(null);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [reports, setReports] = useState([]);
  const [logs, setLogs] = useState([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [banModal, setBanModal] = useState(null);
  const [warnModal, setWarnModal] = useState(null);
  const [broadcast, setBroadcast] = useState('');

  const loadAll = async (query = '') => {
    try {
      const jobs = [];
      if (isDev) {
        jobs.push(['stats', api('/admin/stats')]);
        jobs.push(['users', api(`/admin/users${query ? `?q=${encodeURIComponent(query)}` : ''}`)]);
        jobs.push(['logs', api('/admin/logs')]);
      }
      jobs.push(['posts', api('/admin/posts')]);
      jobs.push(['comments', api('/admin/comments')]);
      jobs.push(['communities', api('/communities')]);
      jobs.push(['reports', api('/admin/reports')]);
      const res = await Promise.all(jobs.map(([k, j]) => j.then((v) => [k, v])));
      const byKey = Object.fromEntries(res);
      if (byKey.stats) setStats(byKey.stats);
      if (byKey.users) setUsers(byKey.users);
      if (byKey.posts) setPosts(byKey.posts);
      if (byKey.comments) setComments(byKey.comments);
      if (byKey.communities) setCommunities(byKey.communities);
      if (byKey.reports) setReports(byKey.reports);
      if (byKey.logs) setLogs(byKey.logs);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  const loadTheme = async () => {
    try {
      setTheme(await api('/admin/theme'));
    } catch (e) {}
  };

  const setSeasonTheme = async (season) => {
    try {
      setTheme(await api('/admin/theme', { method: 'PUT', body: { season } }));
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    loadAll();
    if (isDev) loadTheme();
  }, []);

  const action = async (fn) => {
    try {
      await fn();
      await loadAll(q);
    } catch (e) {
      setError(e.message);
    }
  };

  const doBan = (reason, days) =>
    action(async () => {
      await api(`/admin/users/${banModal.id}/ban`, { method: 'POST', body: { reason, days: Number(days) } });
      setBanModal(null);
    });

  const doWarn = (text) =>
    action(async () => {
      await api(`/admin/users/${warnModal.id}/warn`, { method: 'POST', body: { text } });
      setWarnModal(null);
    });

  const doBroadcast = (e) => {
    e.preventDefault();
    action(async () => {
      await api('/admin/broadcast', { method: 'POST', body: { text: broadcast } });
      setBroadcast('');
      window.alert('Рассылка отправлена');
    });
  };

  if (error && !stats) return <div className="page"><div className="card" style={{ padding: 20 }}>⚠️ {error}</div></div>;

  return (
    <div className="page admin-page">
      {isDev && theme && (
        <div className="card admin-theme-card">
          <div className="admin-theme-card__head">
            <b>Сезонное оформление</b>
            <span className="muted">
              Сейчас: {theme.mode === 'auto' ? `авто (${theme.season === 'winter' ? 'зима' : theme.season === 'spring' ? 'весна' : theme.season === 'summer' ? 'лето' : theme.season === 'autumn' ? 'осень' : 'нет'})` : theme.mode === 'winter' ? 'зима' : theme.mode === 'spring' ? 'весна' : theme.mode === 'summer' ? 'лето' : theme.mode === 'autumn' ? 'осень' : 'без эффектов'}
            </span>
          </div>
          <div className="admin-theme-card__btns">
            {[['auto', 'Авто (по сезону)'], ['winter', 'Зима'], ['spring', 'Весна'], ['summer', 'Лето'], ['autumn', 'Осень'], ['none', 'Без эффектов']].map(([id, label]) => (
              <button
                key={id}
                className={theme.mode === id ? 'btn' : 'btn btn-secondary'}
                onClick={() => setSeasonTheme(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="admin-tabs">
        {[
          ['stats', '📊 Статистика'],
          ['users', '👥 Пользователи'],
          ['reports', '🚩 Жалобы'],
          ['content', '📝 Контент'],
          ['communities', '🏛 Сообщества'],
          ['logs', '🕘 Логи'],
        ].map(([id, label]) => (
          <button key={id} className={tab === id ? 'admin-tab active' : 'admin-tab'} onClick={() => setTab(id)}>
            {label}{id === 'reports' && reports.length > 0 ? ` (${reports.length})` : ''}
          </button>
        ))}
      </div>

      {error && <div className="error-text">{error}</div>}

      {tab === 'stats' && stats && (
        <>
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
              ['Заблокированных', stats.bannedUsers, '⛔'],
              ['Удалённых аккаунтов', stats.deletedUsers, '🗑'],
              ['Открытых жалоб', stats.reportsOpen, '🚩'],
              ['Жалоб всего', stats.reportsTotal, '📮'],
            ].map(([label, value, icon]) => (
              <div className="admin-stat" key={label}>
                <span className="admin-stat__icon">{icon}</span>
                <b>{value}</b>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <div className="card" style={{ padding: 16, marginTop: 16 }}>
            <h3 style={{ marginBottom: 10 }}>📢 Рассылка уведомлений всем пользователям</h3>
            <form className="admin-search" onSubmit={doBroadcast}>
              <input placeholder="Текст объявления" value={broadcast} onChange={(e) => setBroadcast(e.target.value)} required />
              <button className="btn">Отправить</button>
            </form>
          </div>
        </>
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
                <span className="muted">
                  {u.email} · {u.posts} запис.
                  {u.state === 'deleted' && ' · УДАЛЁН'}
                  {u.ban && ` · БАН: ${u.ban.reason} (${u.ban.permanent ? 'навсегда' : `до ${new Date(u.ban.until).toLocaleDateString('ru-RU')}`})`}
                </span>
              </div>
              <div className="member-row__actions">
                <select value={u.role} onChange={(e) => action(() => api(`/admin/users/${u.id}/role`, { method: 'POST', body: { role: e.target.value } }))} disabled={u.id === me.id}>
                  <option value="user">Пользователь</option>
                  <option value="moderator">Модератор</option>
                  <option value="developer">Разработчик</option>
                </select>
                <button className="btn btn-secondary" onClick={() => action(() => api(`/admin/users/${u.id}/verify`, { method: 'POST', body: { verified: !u.verified } }))}>
                  {u.verified ? 'Снять галочку' : '✅ Подтвердить'}
                </button>
                {u.ban ? (
                  <button className="btn btn-secondary" onClick={() => action(() => api(`/admin/users/${u.id}/unban`, { method: 'POST', body: {} }))}>Разбанить</button>
                ) : (
                  <button className="btn btn-secondary admin-danger" disabled={u.id === me.id} onClick={() => setBanModal(u)}>Заблокировать</button>
                )}
                <button className="btn btn-secondary" disabled={u.id === me.id} onClick={() => setWarnModal(u)}>⚠️ Предупредить</button>
                {u.state === 'deleted' ? (
                  <button className="btn btn-secondary" onClick={() => action(() => api(`/admin/users/${u.id}/restore`, { method: 'POST', body: {} }))}>Восстановить</button>
                ) : (
                  <button className="btn btn-secondary admin-danger" disabled={u.id === me.id} onClick={() => { if (window.confirm(`Удалить аккаунт ${u.fullName}?`)) action(() => api(`/admin/users/${u.id}/delete`, { method: 'POST', body: {} })); }}>Удалить акк.</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'reports' && (
        <div className="card" style={{ padding: 16 }}>
          {reports.length === 0 && <p className="muted">Открытых жалоб нет</p>}
          {reports.map((r) => (
            <div className="admin-report" key={r.id}>
              <div className="admin-report__main">
                <b>
                  {r.targetType === 'post' && '📝 Запись'}
                  {r.targetType === 'comment' && '💬 Комментарий'}
                  {r.targetType === 'user' && '👤 Профиль'}
                  {r.targetType === 'community' && '🏛 Сообщество'}
                  {r.target?.author && <> — {r.target.author.fullName}</>}
                </b>
                <span>{r.target?.label}</span>
                {r.reason && <span className="muted">Причина: «{r.reason}»</span>}
                <span className="muted">Отправил: {r.reporter?.fullName} · {timeAgo(r.createdAt)}</span>
              </div>
              <div className="member-row__actions">
                <button className="btn btn-secondary admin-danger" onClick={() => action(() => api(`/admin/reports/${r.id}/resolve`, { method: 'POST', body: { action: 'delete' } }))}>
                  Удалить контент
                </button>
                <button className="btn btn-secondary" onClick={() => action(() => api(`/admin/reports/${r.id}/resolve`, { method: 'POST', body: { action: 'dismiss' } }))}>
                  Отклонить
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

      {tab === 'logs' && (
        <div className="card" style={{ padding: 16 }}>
          {logs.length === 0 && <p className="muted">Журнал пуст</p>}
          {logs.map((l) => (
            <div className="admin-log" key={l.id}>
              <div>
                <b>{l.action}</b>
                <span className="muted">
                  {l.admin ? `${l.admin.fullName}` : '—'}{l.details ? ` · ${l.details}` : ''}
                </span>
              </div>
              <span className="muted">{timeAgo(l.createdAt)}</span>
            </div>
          ))}
        </div>
      )}

      {banModal && (
        <Modal title={`Блокировка: ${banModal.fullName}`} onClose={() => setBanModal(null)}>
          <form
            className="modal__form"
            onSubmit={(e) => {
              e.preventDefault();
              doBan(new FormData(e.target).get('reason'), new FormData(e.target).get('days'));
            }}
          >
            <input name="reason" placeholder="Причина блокировки" defaultValue="Нарушение правил" required />
            <select name="days" defaultValue="0">
              {BAN_TERMS.map(([v, label]) => (
                <option key={v} value={v}>{label}</option>
              ))}
            </select>
            <div className="muted">При блокировке все сессии пользователя будут завершены.</div>
            <button className="btn admin-danger">Заблокировать</button>
          </form>
        </Modal>
      )}

      {warnModal && (
        <Modal title={`Предупреждение: ${warnModal.fullName}`} onClose={() => setWarnModal(null)}>
          <form
            className="modal__form"
            onSubmit={(e) => {
              e.preventDefault();
              doWarn(new FormData(e.target).get('text'));
            }}
          >
            <input name="text" placeholder="Текст предупреждения" defaultValue="Пожалуйста, соблюдайте правила" required />
            <div className="muted">Пользователь получит уведомление.</div>
            <button className="btn">Отправить</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
