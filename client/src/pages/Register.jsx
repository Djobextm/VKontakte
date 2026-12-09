import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { ensureKeys } from '../crypto';
import { useApp } from '../App';

export default function Register() {
  const { login } = useApp();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api('/auth/register', { method: 'POST', body: form });
      await ensureKeys(form.password, r.token, r.user.id).catch(() => {});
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
        <h2 style={{ textAlign: 'center' }}>Регистрация</h2>
        <input placeholder="Имя" value={form.firstName} onChange={set('firstName')} required />
        <input placeholder="Фамилия" value={form.lastName} onChange={set('lastName')} required />
        <input placeholder="Email" type="email" value={form.email} onChange={set('email')} required />
        <input placeholder="Пароль" type="password" minLength={6} value={form.password} onChange={set('password')} required />
        {error && <div className="error-text">{error}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Создаём аккаунт…' : 'Создать аккаунт'}</button>
        <div style={{ textAlign: 'center' }} className="muted">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </div>
      </form>
    </div>
  );
}
