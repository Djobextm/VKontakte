import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';
import { IconMoon, IconSun, IconCheck } from '../components/icons';

export default function Settings() {
  const { me, setMe } = useApp();
  const [form, setForm] = useState({
    firstName: me.firstName,
    lastName: me.lastName,
    status: me.status || '',
    city: me.city || '',
    birthday: me.birthday || '',
    bio: me.bio || '',
    interests: me.interests || '',
    favMusic: me.favMusic || '',
    favFilms: me.favFilms || '',
    favBooks: me.favBooks || '',
    activities: me.activities || '',
    education: me.education || '',
    career: me.career || '',
    website: me.website || '',
  });
  const [privacy, setPrivacy] = useState(me.privacy || 'all');
  const [blacklist, setBlacklist] = useState([]);
  const [avatar, setAvatar] = useState(null);
  const [saved, setSaved] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('svyaz_theme') || 'light');

  useEffect(() => {
    api('/me/blacklist').then(setBlacklist).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('svyaz_theme', next);
    document.documentElement.dataset.theme = next;
  };

  const submit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    fd.append('privacy', privacy);
    if (avatar) fd.append('avatar', avatar);
    const user = await fetch('/api/users/me', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${localStorage.getItem('svyaz_token')}` },
      body: fd,
    }).then((r) => r.json());
    setMe(user);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const unblock = async (id) => {
    await api(`/users/${id}/unblock`, { method: 'POST' });
    setBlacklist(await api('/me/blacklist'));
  };

  return (
    <div className="content" style={{ maxWidth: 560 }}>
      <div className="card">
        <div className="card__header">Настройки профиля</div>
        <form className="form" onSubmit={submit}>
          <div className="row">
            <Avatar user={me} size={72} />
            <label className="btn btn--secondary" style={{ cursor: 'pointer' }}>
              Сменить фото
              <input type="file" accept="image/*" hidden onChange={(e) => setAvatar(e.target.files[0])} />
            </label>
          </div>
          <input placeholder="Имя" value={form.firstName} onChange={set('firstName')} required />
          <input placeholder="Фамилия" value={form.lastName} onChange={set('lastName')} required />
          <input placeholder="Статус" value={form.status} onChange={set('status')} />
          <input placeholder="Город" value={form.city} onChange={set('city')} />
          <input placeholder="День рождения (напр. 01.01.2000)" value={form.birthday} onChange={set('birthday')} />
          <textarea placeholder="О себе" rows={3} value={form.bio} onChange={set('bio')} />
          <input placeholder="Интересы" value={form.interests} onChange={set('interests')} />
          <input placeholder="Любимая музыка" value={form.favMusic} onChange={set('favMusic')} />
          <input placeholder="Любимые фильмы" value={form.favFilms} onChange={set('favFilms')} />
          <input placeholder="Любимые книги" value={form.favBooks} onChange={set('favBooks')} />
          <input placeholder="Деятельность" value={form.activities} onChange={set('activities')} />
          <input placeholder="Образование" value={form.education} onChange={set('education')} />
          <input placeholder="Карьера" value={form.career} onChange={set('career')} />
          <input placeholder="Веб-сайт" value={form.website} onChange={set('website')} />
          <div className="row">
            <label className="muted">Кто может смотреть мой профиль:</label>
            <select
              value={privacy}
              onChange={(e) => setPrivacy(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--divider)', background: 'var(--card)', color: 'var(--text)' }}
            >
              <option value="all">Все пользователи</option>
              <option value="friends">Только друзья</option>
            </select>
          </div>
          <div className="row">
            <button className="btn">Сохранить</button>
            {saved && <span style={{ color: 'var(--green)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>Сохранено <IconCheck size={12} /></span>}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card__header">Оформление</div>
        <div className="theme-toggle">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{theme === 'dark' ? <IconMoon size={15} /> : <IconSun size={15} />}{theme === 'dark' ? 'Тёмная тема' : 'Светлая тема'}</span>
          <span className="spacer" />
          <button type="button" className={`switch${theme === 'dark' ? ' on' : ''}`} onClick={toggleTheme} aria-label="Переключить тему" />
        </div>
      </div>

      <div className="card">
        <div className="card__header">Чёрный список <span className="muted">{blacklist.length}</span></div>
        {blacklist.map((u) => (
          <div className="row" key={u.id} style={{ padding: '8px 16px' }}>
            <Avatar user={u} size={36} />
            <span style={{ flex: 1 }}>{u.fullName}</span>
            <button className="btn btn--secondary btn--sm" onClick={() => unblock(u.id)}>Разблокировать</button>
          </div>
        ))}
        {blacklist.length === 0 && <div className="card__body muted">Список пуст</div>}
      </div>
    </div>
  );
}
