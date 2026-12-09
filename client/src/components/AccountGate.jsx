import React, { useState } from 'react';
import { api } from '../api';
import { IconLock, IconTrash } from './icons';

const fmtDate = (ts) => new Date(ts).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export function BannedScreen({ ban }) {
  return (
    <div className="gate-page">
      <div className="gate-card">
        <div className="gate-icon"><IconLock size={30} /></div>
        <h1>Аккаунт заблокирован</h1>
        <p className="gate-text">Ваша страница была заблокирована администрацией.</p>
        {ban?.reason && <p className="gate-reason">Причина: <b>{ban.reason}</b></p>}
        {ban?.until ? (
          <p className="gate-text">Дата разблокировки: <b>{fmtDate(ban.until)}</b></p>
        ) : (
          <p className="gate-text">Аккаунт заблокирован <b>навсегда</b>.</p>
        )}
        <p className="gate-hint">Если вы считаете блокировку ошибочной, напишите в поддержку.</p>
        <button className="btn" onClick={() => { localStorage.removeItem('svyaz_token'); window.location.href = '/login'; }}>Понятно</button>
      </div>
    </div>
  );
}

export function DeletedScreen({ onRestored }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const restore = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api('/auth/restore', { method: 'POST', body: { email, password } });
      onRestored(r.token, r.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="gate-page">
      <div className="gate-card">
        <div className="gate-icon"><IconTrash size={30} /></div>
        <h1>Аккаунт удалён</h1>
        <p className="gate-text">Страница была удалена. Вы можете восстановить её, войдя с тем же email и паролем.</p>
        <form className="gate-form" onSubmit={restore}>
          <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input placeholder="Пароль" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <div className="error-text">{error}</div>}
          <button className="btn" disabled={busy}>{busy ? 'Восстановление…' : 'Восстановить аккаунт'}</button>
        </form>
      </div>
    </div>
  );
}

export function DeletedProfilePage() {
  return (
    <div className="page">
      <div className="card profile-state">
        <div className="profile-state__icon"><IconTrash size={30} /></div>
        <h2>Страница удалена</h2>
        <p className="muted">Пользователь удалил свою страницу либо аккаунт был удалён администрацией.</p>
      </div>
    </div>
  );
}

export function BlockedProfilePage({ user }) {
  return (
    <div className="page">
      <div className="card profile-state">
        <div className="profile-state__icon"><IconLock size={30} /></div>
        <h2>Страница заблокирована</h2>
        {user.reason && <p className="muted">Причина: <b>{user.reason}</b></p>}
        <p className="muted">
          {user.permanent ? 'Аккаунт заблокирован навсегда.' : `Заблокирован до ${fmtDate(user.until)}.`}
        </p>
      </div>
    </div>
  );
}
