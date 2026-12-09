import React, { useState } from 'react';
import { api } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';

export default function Settings() {
  const { me, setMe, refresh } = useApp();
  const [form, setForm] = useState({
    firstName: me.firstName,
    lastName: me.lastName,
    status: me.status || '',
    city: me.city || '',
    birthday: me.birthday || '',
    bio: me.bio || '',
  });
  const [avatar, setAvatar] = useState(null);
  const [saved, setSaved] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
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
          <div className="row">
            <button className="btn">Сохранить</button>
            {saved && <span style={{ color: 'var(--green)' }}>Сохранено ✓</span>}
          </div>
        </form>
      </div>
    </div>
  );
}
