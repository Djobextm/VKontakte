import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useApp } from '../App';
import {
  IconNews, IconUsers, IconMail, IconBell, IconMenu,
  IconUser, IconCommunity, IconPhoto, IconNote, IconTv, IconClips,
  IconBookmark, IconNotes, IconDoc, IconGift, IconGame,
} from './icons';

// Нижняя навигация мобильной версии (как в приложении VK)
export default function MobileNav() {
  const { me, unreadMessages, unreadNotifications } = useApp();
  const [open, setOpen] = useState(false);

  const more = [
    { to: `/profile/${me.id}`, Icon: IconUser, label: 'Моя страница' },
    { to: '/communities', Icon: IconCommunity, label: 'Сообщества' },
    { to: `/photos/user/${me.id}`, Icon: IconPhoto, label: 'Фотографии' },
    { to: '/music', Icon: IconNote, label: 'Музыка' },
    { to: '/video', Icon: IconTv, label: 'Видео' },
    { to: '/clips', Icon: IconClips, label: 'Клипы' },
    { to: '/bookmarks', Icon: IconBookmark, label: 'Закладки' },
    { to: '/notes', Icon: IconNotes, label: 'Заметки' },
    { to: '/docs', Icon: IconDoc, label: 'Документы' },
    { to: '/gifts', Icon: IconGift, label: 'Подарки' },
    { to: '/games', Icon: IconGame, label: 'Игры' },
  ];

  return (
    <>
      {open && <div className="mobilenav-sheet-overlay" onClick={() => setOpen(false)} />}
      {open && (
        <div className="mobilenav-sheet">
          <div className="mobilenav-sheet__head">
            <b>Ещё</b>
            <button onClick={() => setOpen(false)}>×</button>
          </div>
          <div className="mobilenav-sheet__grid">
            {more.map((it) => (
              <Link key={it.to} to={it.to} className="mobilenav-sheet__item" onClick={() => setOpen(false)}>
                <it.Icon size={22} />
                <span>{it.label}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
      <nav className="mobilenav">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          <IconNews size={22} />
        </NavLink>
        <NavLink to="/friends" className={({ isActive }) => (isActive ? 'active' : '')}>
          <IconUsers size={22} />
        </NavLink>
        <NavLink to="/im" className={({ isActive }) => (isActive ? 'active' : '')}>
          <IconMail size={22} />
          {unreadMessages > 0 && <span className="mobilenav__badge">{unreadMessages > 99 ? '99+' : unreadMessages}</span>}
        </NavLink>
        <NavLink to="/notifications" className={({ isActive }) => (isActive ? 'active' : '')}>
          <IconBell size={22} />
          {unreadNotifications > 0 && <span className="mobilenav__badge">{unreadNotifications > 99 ? '99+' : unreadNotifications}</span>}
        </NavLink>
        <button className={open ? 'active' : ''} onClick={() => setOpen((v) => !v)} aria-label="Ещё">
          <IconMenu size={22} />
        </button>
      </nav>
    </>
  );
}
