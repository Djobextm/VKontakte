import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, timeAgo } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';
import Verified from '../components/Verified';
import { IconUser, IconShield, IconDesktop, IconClock, IconBell, IconCard, IconApps, IconDoor, IconBack } from '../components/icons';

const MENU = [
  { id: 'profile', label: 'Профиль', icon: IconUser },
  { id: 'security', label: 'Безопасность и вход', icon: IconShield },
  { id: 'sessions', label: 'Сессии и устройства', icon: IconDesktop },
  { id: 'history', label: 'История активности', icon: IconClock },
  { id: 'notifications', label: 'Уведомления', icon: IconBell },
  { id: 'payments', label: 'Платежи и переводы', icon: IconCard },
  { id: 'apps', label: 'Сервисы и сайты', icon: IconApps },
];

export default function VKID() {
  const { me, logout } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState('profile');
  const [data, setData] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [history, setHistory] = useState([]);
  const [notif, setNotif] = useState(null);
  const [pay, setPay] = useState(null);
  const [apps, setApps] = useState([]);
  const [codes, setCodes] = useState([]);
  const [msg, setMsg] = useState('');
  const [exitAsk, setExitAsk] = useState(false);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({});
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', repeat: '' });
  const [pwOff, setPwOff] = useState('');
  const [delPw, setDelPw] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [topup, setTopup] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payTitle, setPayTitle] = useState('');

  const loadAll = async () => {
    const [d, s, h, n, p, a] = await Promise.all([
      api('/svyazid'),
      api('/svyazid/sessions'),
      api('/svyazid/history'),
      api('/svyazid/notifications'),
      api('/svyazid/payments'),
      api('/svyazid/apps'),
    ]);
    setData(d);
    setForm({ firstName: d.firstName, lastName: d.lastName, phone: d.phone, sex: d.sex, birthday: d.birthday });
    setSessions(s);
    setHistory(h);
    setNotif(n);
    setPay(p);
    setApps(a);
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const flash = (t) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 2500);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/svyazid/profile', { method: 'PUT', body: form });
      await loadAll();
      flash('Изменения сохранены');
    } catch (err) {
      flash(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.repeat) return flash('Пароли не совпадают');
    setBusy(true);
    try {
      await api('/svyazid/password', { method: 'POST', body: { currentPassword: pw.currentPassword, newPassword: pw.newPassword } });
      setPw({ currentPassword: '', newPassword: '', repeat: '' });
      await loadAll();
      flash('Пароль изменён, другие сессии завершены');
    } catch (err) {
      flash(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggle2FA = async (enable) => {
    setBusy(true);
    try {
      const body = enable ? { enabled: true } : { enabled: false, password: pwOff };
      const r = await api('/svyazid/2fa', { method: 'POST', body });
      setCodes(r.codes || []);
      setPwOff('');
      await loadAll();
      flash(r.twoFA ? 'Двухфакторная аутентификация включена' : 'Двухфакторная аутентификация выключена');
    } catch (err) {
      flash(err.message);
    } finally {
      setBusy(false);
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm('Удалить аккаунт? Восстановить его можно будет только через форму восстановления.')) return;
    setBusy(true);
    try {
      await api('/svyazid/delete', { method: 'POST', body: { password: delPw } });
      setDelPw('');
      logout();
    } catch (err) {
      flash(err.message);
    } finally {
      setBusy(false);
    }
  };

  const regenCodes = async () => {
    const r = await api('/svyazid/codes/regenerate', { method: 'POST', body: {} });
    setCodes(r.codes);
    flash('Новые резервные коды сгенерированы');
  };

  const endSession = async (id) => {
    const r = await api(`/svyazid/sessions/${id}`, { method: 'DELETE' });
    if (r.current) return logout();
    await loadAll();
    flash('Сессия завершена');
  };

  const endOthers = async () => {
    await api('/svyazid/sessions/others', { method: 'DELETE' });
    await loadAll();
    flash('Все другие сессии завершены');
  };

  const saveNotif = async (patch) => {
    const r = await api('/svyazid/notifications', { method: 'PUT', body: patch });
    setNotif(r);
  };

  const addCard = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/svyazid/cards', { method: 'POST', body: { number: cardNumber } });
      setCardNumber('');
      await loadAll();
      flash('Карта привязана');
    } catch (err) {
      flash(err.message);
    } finally {
      setBusy(false);
    }
  };

  const doTopup = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/svyazid/payments/topup', { method: 'POST', body: { amount: topup } });
      setTopup('');
      await loadAll();
      flash('Пополнение выполнено');
    } catch (err) {
      flash(err.message);
    } finally {
      setBusy(false);
    }
  };

  const doPay = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/svyazid/payments/pay', { method: 'POST', body: { amount: payAmount, title: payTitle } });
      setPayAmount('');
      setPayTitle('');
      await loadAll();
      flash('Оплата прошла');
    } catch (err) {
      flash(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <div className="vkid-page"><div className="empty">Загрузка…</div></div>;

  return (
    <div className="vkid-page">
      <div className="vkid-top">
        <div className="vkid-logo">SVYAZ <b>ID</b></div>
        <div className="vkid-top__user" onClick={() => navigate(`/profile/${me.id}`)}>
          <Avatar user={{ ...data, avatar: data.avatar }} size={36} />
          <span>{data.firstName}<br />{data.lastName} {data.verified && <Verified size={14} />}</span>
        </div>
      </div>
      <div className="vkid-body">
        <aside className="vkid-menu">
          {MENU.map((m) => (
            <button key={m.id} className={tab === m.id ? 'vkid-menu__item active' : 'vkid-menu__item'} onClick={() => setTab(m.id)}>
              <span className="vkid-menu__icon"><m.icon size={16} /></span>
              {m.label}
            </button>
          ))}
          <button className="vkid-menu__item" onClick={() => setExitAsk(true)}><span className="vkid-menu__icon"><IconDoor size={16} /></span>Выйти</button>
          <button className="vkid-menu__item" onClick={() => navigate('/')}><span className="vkid-menu__icon"><IconBack size={16} /></span>Вернуться в Связь</button>
        </aside>
        <main className="vkid-content">
          {msg && <div className="vkid-flash">{msg}</div>}

          {tab === 'profile' && (
            <>
              <div className="vkid-card">
                <h3>Личные данные</h3>
                <form className="vkid-form" onSubmit={saveProfile}>
                  <label>Имя<input value={form.firstName || ''} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></label>
                  <label>Фамилия<input value={form.lastName || ''} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></label>
                  <label>Пол
                    <select value={form.sex || ''} onChange={(e) => setForm({ ...form, sex: e.target.value })}>
                      <option value="">Не указан</option>
                      <option value="male">Мужской</option>
                      <option value="female">Женский</option>
                    </select>
                  </label>
                  <label>Дата рождения<input placeholder="ДД.ММ.ГГГГ" value={form.birthday || ''} onChange={(e) => setForm({ ...form, birthday: e.target.value })} /></label>
                  <label>Телефон<input placeholder="+7 900 000-00-00" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
                  <div className="vkid-hint">Email: <b>{data.email}</b> — подтверждён ✅</div>
                  <button className="btn" disabled={busy}>Сохранить</button>
                </form>
              </div>
              <div className="vkid-card">
                <h3>Подтверждение профиля</h3>
                {data.verified ? (
                  <p className="vkid-ok"><Verified size={18} /> Ваш профиль подтверждён. Синяя галочка отображается рядом с вашим именем.</p>
                ) : (
                  <p className="muted">Профиль не подтверждён. Синяя галочка выдаётся администрацией после проверки данных.</p>
                )}
              </div>
            </>
          )}

          {tab === 'security' && (
            <>
              <div className="vkid-card">
                <h3>Пароль</h3>
                <form className="vkid-form" onSubmit={changePassword}>
                  <label>Текущий пароль<input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /></label>
                  <label>Новый пароль<input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required /></label>
                  <label>Повторите новый пароль<input type="password" value={pw.repeat} onChange={(e) => setPw({ ...pw, repeat: e.target.value })} required /></label>
                  <button className="btn" disabled={busy}>Изменить пароль</button>
                </form>
              </div>
              <div className="vkid-card">
                <h3>Двухфакторная аутентификация</h3>
                {data.twoFA ? (
                  <>
                    <p className="vkid-ok">✅ Включена. При входе запрашивается код подтверждения.</p>
                    <div className="vkid-row">
                      <input type="password" placeholder="Пароль для отключения" value={pwOff} onChange={(e) => setPwOff(e.target.value)} />
                      <button className="btn btn-secondary" disabled={busy || !pwOff} onClick={() => toggle2FA(false)}>Выключить</button>
                    </div>
                    <h4>Резервные коды</h4>
                    <div className="vkid-codes">
                      {(codes.length ? codes : []).map((c) => <code key={c}>{c}</code>)}
                    </div>
                    <button className="btn btn-secondary" onClick={regenCodes}>Сгенерировать новые коды</button>
                  </>
                ) : (
                  <>
                    <p className="muted">Дополнительная защита: при входе, кроме пароля, потребуется код подтверждения.</p>
                    <button className="btn" disabled={busy} onClick={() => toggle2FA(true)}>Включить подтверждение входа</button>
                  </>
                )}
              </div>
            </>
          )}

          {tab === 'security' && (
            <div className="vkid-card vkid-danger">
              <h3>Удаление аккаунта</h3>
              <p className="muted">Страница и все данные будут помечены удалёнными. Войти можно будет только через восстановление.</p>
              <div className="vkid-row">
                <input type="password" placeholder="Пароль для подтверждения" value={delPw} onChange={(e) => setDelPw(e.target.value)} />
                <button className="btn admin-danger" disabled={busy || !delPw} onClick={deleteAccount}>Удалить аккаунт</button>
              </div>
            </div>
          )}

          {tab === 'sessions' && (
            <div className="vkid-card">
              <div className="vkid-card__head">
                <h3>Сессии и устройства</h3>
                <button className="btn btn-secondary" onClick={endOthers}>Завершить все другие</button>
              </div>
              {sessions.map((s) => (
                <div className="vkid-session" key={s.id}>
                  <div className="vkid-session__icon">{s.current ? <span className="vkid-dot" /> : <IconDesktop size={18} />}</div>
                  <div className="vkid-session__info">
                    <b>{s.device} {s.current && <span className="vkid-tag">текущая сессия</span>}</b>
                    <span className="muted">{s.ua?.slice(0, 80) || 'Неизвестный браузер'}</span>
                    <span className="muted">IP: {s.ip || '—'} · активность {timeAgo(s.lastActive)}</span>
                  </div>
                  {!s.current && <button className="btn btn-secondary" onClick={() => endSession(s.id)}>Завершить</button>}
                  {s.current && <button className="btn btn-secondary" onClick={() => endSession(s.id)}>Выйти</button>}
                </div>
              ))}
            </div>
          )}

          {tab === 'history' && (
            <div className="vkid-card">
              <h3>История активности</h3>
              {history.length === 0 && <p className="muted">История пуста</p>}
              {history.map((h) => (
                <div className="vkid-history__row" key={h.id}>
                  <div>
                    <b>{h.type}</b>
                    <span className="muted">{h.device} · IP: {h.ip || '—'}</span>
                  </div>
                  <span className="muted">{timeAgo(h.createdAt)}</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'notifications' && notif && (
            <div className="vkid-card">
              <h3>Уведомления</h3>
              {[
                ['comments', 'Комментарии к моим записям'],
                ['likes', 'Отметки «Мне нравится»'],
                ['messages', 'Новые сообщения'],
                ['friends', 'Заявки в друзья'],
                ['mentions', 'Упоминания'],
                ['events', 'События сообществ'],
                ['sound', 'Звук уведомлений'],
                ['email', 'Email-уведомления'],
              ].map(([key, label]) => (
                <label className="vkid-switch-row" key={key}>
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={!!notif[key]}
                    onChange={(e) => saveNotif({ [key]: e.target.checked })}
                  />
                </label>
              ))}
            </div>
          )}

          {tab === 'payments' && pay && (
            <>
              <div className="vkid-card">
                <h3>SVYAZ Pay</h3>
                <div className="vkid-balance">{pay.balance} ₽</div>
                <form className="vkid-row" onSubmit={doTopup}>
                  <input placeholder="Сумма пополнения, ₽" type="number" min="1" value={topup} onChange={(e) => setTopup(e.target.value)} required />
                  <button className="btn" disabled={busy}>Пополнить</button>
                </form>
                <form className="vkid-row" onSubmit={doPay}>
                  <input placeholder="Назначение платежа" value={payTitle} onChange={(e) => setPayTitle(e.target.value)} />
                  <input placeholder="Сумма, ₽" type="number" min="1" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required />
                  <button className="btn btn-secondary" disabled={busy}>Оплатить</button>
                </form>
              </div>
              <div className="vkid-card">
                <h3>Карты</h3>
                {pay.cards.map((c) => (
                  <div className="vkid-cardrow" key={c.id}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IconCard size={14} /> {c.name}</span>
                    <button className="btn btn-secondary" onClick={async () => { await api(`/svyazid/cards/${c.id}`, { method: 'DELETE' }); await loadAll(); }}>Удалить</button>
                  </div>
                ))}
                <form className="vkid-row" onSubmit={addCard}>
                  <input placeholder="Номер карты" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} required />
                  <button className="btn" disabled={busy}>Привязать</button>
                </form>
              </div>
              <div className="vkid-card">
                <h3>История операций</h3>
                {pay.transactions.length === 0 && <p className="muted">Операций пока нет</p>}
                {pay.transactions.map((t) => (
                  <div className="vkid-history__row" key={t.id}>
                    <div>
                      <b>{t.title}</b>
                      <span className="muted">{timeAgo(t.createdAt)}</span>
                    </div>
                    <b className={t.amount > 0 ? 'vkid-plus' : ''}>{t.amount > 0 ? '+' : ''}{t.amount} ₽</b>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'apps' && (
            <div className="vkid-card">
              <h3>Сервисы и сайты</h3>
              <p className="muted">Приложения, которые могут использовать ваш аккаунт SVYAZ ID</p>
              {apps.length === 0 && <p className="muted">Нет подключённых сервисов</p>}
              {apps.map((a) => (
                <div className="vkid-cardrow" key={a.name}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IconApps size={14} /> {a.name} <span className="muted">с {timeAgo(a.connectedAt)}</span></span>
                  <button className="btn btn-secondary" onClick={async () => { await api(`/svyazid/apps/${encodeURIComponent(a.name)}/disconnect`, { method: 'POST', body: {} }); await loadAll(); }}>Отключить</button>
                </div>
              ))}
              {!apps.some((a) => a.name === 'Связь') && (
                <button className="btn" onClick={async () => { await api('/svyazid/apps/' + encodeURIComponent('Связь') + '/connect', { method: 'POST', body: {} }); await loadAll(); }}>Подключить «Связь»</button>
              )}
            </div>
          )}
        </main>
      </div>
      {exitAsk && (
        <div className="modal-overlay" onClick={() => setExitAsk(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
            <div className="modal__head">
              <b>Выход</b>
              <button className="modal__close" onClick={() => setExitAsk(false)}>✕</button>
            </div>
            <p style={{ margin: '0 0 16px' }}>Вы действительно хотите выйти из аккаунта SVYAZ ID?</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setExitAsk(false)}>Отмена</button>
              <button className="btn admin-danger" onClick={logout}>Выйти</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
