import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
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
      login(r.token, r.user);
    } catch (err) {
      setError(err.message);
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
        {!need2fa ? (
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
