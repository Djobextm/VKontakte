import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../App';
import Avatar from './Avatar';
import { IconBell, IconMail } from './icons';

export default function Header() {
  const { me, logout, unreadMessages, unreadNotifications } = useApp();
  const [q, setQ] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="header">
      <Link to="/" className="header__logo">
        <img src="/logo.svg" alt="Связь" />
        Связь
      </Link>
      <form onSubmit={submitSearch}>
        <input
          className="header__search"
          placeholder="Поиск"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </form>
      <div className="header__right">
        <button className="header__iconbtn" title="Уведомления" onClick={() => navigate('/notifications')}>
          <IconBell size={20} />
          {unreadNotifications > 0 && <span className="header__badge">{unreadNotifications}</span>}
        </button>
        <button className="header__iconbtn" title="Сообщения" onClick={() => navigate('/im')}>
          <IconMail size={20} />
          {unreadMessages > 0 && <span className="header__badge">{unreadMessages}</span>}
        </button>
        <div style={{ position: 'relative' }} ref={menuRef}>
          <div className="header__me" onClick={() => setMenuOpen((v) => !v)}>
            <Avatar user={me} size={34} />
            <span>{me.firstName}</span>
          </div>
          {menuOpen && (
            <div className="dropdown">
              <Link to={`/profile/${me.id}`} onClick={() => setMenuOpen(false)}>Моя страница</Link>
              <Link to="/svyazid" onClick={() => setMenuOpen(false)}>Управление SVYAZ ID</Link>
              <Link to="/settings" onClick={() => setMenuOpen(false)}>Настройки</Link>
              {(me.isAdmin || me.isModerator) && <Link to="/admin" onClick={() => setMenuOpen(false)}>Админ-панель</Link>}
              <button onClick={logout}>Выйти</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
