import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { ensureKeys } from '../crypto';
import { IconLock, IconTrash } from '../components/icons';
import { useApp } from '../App';

export default function Login() {
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [need2fa, setNeed2fa] = useState(false);
  const [demoCode, setDemoCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ban, setBan] = useState(null);
  const [deleted, setDeleted] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = need2fa ? { email, password, code } : { email, password };
      const r = await api('/auth/login', { method: 'POST', body });
      if (r.need2fa) {
        setNeed2fa(true);
        setDemoCode(r.demoCode || '');
        setError('');
        return;
      }
      await ensureKeys(password, r.token, r.user.id).catch(() => {});
      login(r.token, r.user);
    } catch (err) {
      if (err.data?.code === 'banned') setBan(err.data.ban);
      else if (err.data?.code === 'deleted') setDeleted(true);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    setError('');
    try {
      const r = await api('/auth/restore', { method: 'POST', body: { email, password } });
      await ensureKeys(password, r.token, r.user.id).catch(() => {});
      login(r.token, r.user);
    } catch (err) {
      if (err.data?.code === 'banned') setBan(err.data.ban);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="brand">
        <img src="/logo.svg" alt="" width="44" height="44" />
        Связь
      </div>
      <form className="card auth-card form" onSubmit={submit}>
        <h2 style={{ textAlign: 'center' }}>Вход</h2>
        {ban ? (
          <>
            <div className="gate-mini">
              <div className="gate-icon"><IconLock size={30} /></div>
              <b>Аккаунт заблокирован</b>
              {ban.reason && <span className="muted">Причина: {ban.reason}</span>}
              <span className="muted">{ban.until ? `Заблокирован до ${new Date(ban.until).toLocaleString('ru-RU')}` : 'Заблокирован навсегда'}</span>
              <button className="btn btn-secondary" onClick={() => setBan(null)}>Назад</button>
            </div>
          </>
        ) : deleted ? (
          <>
            <div className="gate-mini">
              <div className="gate-icon"><IconTrash size={30} /></div>
              <b>Аккаунт удалён</b>
              <span className="muted">Вы можете восстановить страницу</span>
              <button className="btn" disabled={busy} onClick={restore}>{busy ? 'Восстановление…' : 'Восстановить'}</button>
              <button className="btn btn-secondary" onClick={() => setDeleted(false)}>Назад</button>
            </div>
          </>
        ) : !need2fa ? (
          <>
            <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input placeholder="Пароль" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </>
        ) : (
          <>
            <div className="muted" style={{ textAlign: 'center' }}>
              Введите код подтверждения, отправленный на {email}
            </div>
            <input placeholder="Код из SMS" value={code} onChange={(e) => setCode(e.target.value)} required autoFocus />
            {demoCode && (
              <div className="muted" style={{ textAlign: 'center' }}>
                Демо-режим: код <b>{demoCode}</b>
              </div>
            )}
          </>
        )}
        {error && <div className="error-text">{error}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Вход…' : need2fa ? 'Подтвердить' : 'Войти'}</button>
        <div style={{ textAlign: 'center' }} className="muted">
          Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
        </div>
      </form>
    </div>
  );
}
