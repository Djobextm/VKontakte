import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, timeAgo } from '../api';
import { useApp } from '../App';

const ICONS = { friend_request: '👤', friend_accept: '🤝', like: '❤️', comment: '💬', wall_post: '✍️' };

export default function Notifications() {
  const [items, setItems] = useState([]);
  const navigate = useNavigate();
  const { refreshBadges } = useApp();

  useEffect(() => {
    api('/notifications').then(setItems);
    api('/notifications/read', { method: 'POST' }).then(() => refreshBadges());
  }, []);

  return (
    <div className="content" style={{ maxWidth: 560 }}>
      <div className="card">
        <div className="card__header">Уведомления</div>
        {items.map((n) => (
          <div key={n.id} className={`notif-row${n.read ? '' : ' unread'}`} style={{ cursor: 'pointer' }} onClick={() => n.link && navigate(n.link)}>
            <span style={{ fontSize: 20 }}>{ICONS[n.type] || '🔔'}</span>
            <div style={{ flex: 1 }}>
              <div>{n.text}</div>
              <span className="muted" style={{ fontSize: 12 }}>{timeAgo(n.createdAt)}</span>
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="empty">Уведомлений нет</div>}
      </div>
    </div>
  );
}
