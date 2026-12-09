import React from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../App';
import { IconNews, IconMail, IconUsers, IconCommunity, IconPhoto, IconNote, IconTv, IconClips, IconBookmark, IconNotes, IconDoc, IconGift, IconGame } from './icons';

export default function Sidenav() {
  const { me, unreadMessages } = useApp();
  const items = [
    { to: '/', Icon: IconNews, label: 'Новости' },
    { to: '/im', Icon: IconMail, label: 'Сообщения', count: unreadMessages },
    { to: '/friends', Icon: IconUsers, label: 'Друзья' },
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
    <nav className="sidenav">
      {items.map((it) => (
        <NavLink key={it.to} to={it.to} end={it.to === '/'} className={({ isActive }) => `sidenav__item${isActive ? ' active' : ''}`}>
          <it.Icon size={18} />
          {it.label}
          {it.count > 0 && <span className="count">{it.count > 99 ? '99+' : it.count}</span>}
        </NavLink>
      ))}
    </nav>
  );
}
