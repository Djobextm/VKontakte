import React from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../App';

export default function Sidenav() {
  const { me, unreadMessages } = useApp();
  const items = [
    { to: '/', icon: '📰', label: 'Новости' },
    { to: '/im', icon: '✉️', label: 'Сообщения', count: unreadMessages },
    { to: '/friends', icon: '👥', label: 'Друзья' },
    { to: '/communities', icon: '🏢', label: 'Сообщества' },
    { to: `/photos/user/${me.id}`, icon: '📷', label: 'Фотографии' },
    { to: '/music', icon: '🎵', label: 'Музыка' },
    { to: '/video', icon: '🎬', label: 'Видео' },
    { to: '/clips', icon: '📱', label: 'Клипы' },
    { to: '/bookmarks', icon: '🔖', label: 'Закладки' },
    { to: '/notes', icon: '📝', label: 'Заметки' },
    { to: '/docs', icon: '📄', label: 'Документы' },
    { to: '/gifts', icon: '🎁', label: 'Подарки' },
    { to: '/games', icon: '🎮', label: 'Игры' },
  ];
  return (
    <nav className="sidenav">
      {items.map((it) => (
        <NavLink key={it.to} to={it.to} end={it.to === '/'} className={({ isActive }) => `sidenav__item${isActive ? ' active' : ''}`}>
          <span className="icon">{it.icon}</span>
          {it.label}
          {it.count > 0 && <span className="count">{it.count > 99 ? '99+' : it.count}</span>}
        </NavLink>
      ))}
    </nav>
  );
}
