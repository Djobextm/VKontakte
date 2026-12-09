import React, { useEffect, useState } from 'react';
import { api, timeAgo } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';

export default function Gifts() {
  const { me } = useApp();
  const [gifts, setGifts] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [users, setUsers] = useState([]);
  const [sending, setSending] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api(`/gifts/${me.id}`).then(setGifts);
    api('/gifts/catalog').then(setCatalog);
    api('/users').then((u) => setUsers(u.filter((x) => x.id !== me.id)));
  }, [me.id]);

  const send = async (userId) => {
    await api('/gifts/send', { method: 'POST', body: { userId, giftId: sending.id, message: msg } });
    setSending(null); setMsg('');
  };

  return (
    <div className="content">
      <div className="card">
        <div className="card__header">Каталог подарков</div>
        <div className="gifts-row">
          {catalog.map((g) => (
            <div key={g.id} className="gift-card" onClick={() => setSending(g)}>
              <div className="gift-emoji">{g.emoji}</div>
              <div className="gift-name">{g.name}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card__header">Полученные подарки <span className="muted">{gifts.length}</span></div>
        {gifts.map((g) => (
          <div className="row" key={g.id} style={{ padding: '10px 16px', borderBottom: '1px solid var(--divider)' }}>
            <div className="gift-emoji" style={{ fontSize: 30 }}>{g.emoji}</div>
            <div>
              <Linkish from={g.from} />
              {g.message && <div style={{ fontSize: 13.5 }}>{g.message}</div>}
              <div className="muted" style={{ fontSize: 12 }}>{timeAgo(g.createdAt)}</div>
            </div>
          </div>
        ))}
        {gifts.length === 0 && <div className="card__body muted">Подарков пока нет. Подарите кому-нибудь хороший подарок!</div>}
      </div>

      {sending && (
        <div className="story-viewer" style={{ background: 'rgba(0,0,0,.4)' }} onClick={() => setSending(null)}>
          <div className="card form" style={{ width: 420, maxHeight: '80vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3>Подарок {sending.emoji} «{sending.name}»</h3>
            <input placeholder="Сопроводительное сообщение (необязательно)" value={msg} onChange={(e) => setMsg(e.target.value)} />
            {users.map((u) => (
              <div className="row" key={u.id} style={{ padding: '6px 0', cursor: 'pointer' }} onClick={() => send(u.id)}>
                <Avatar user={u} size={40} />
                <span style={{ fontWeight: 500 }}>{u.fullName}</span>
              </div>
            ))}
            {users.length === 0 && <div className="muted">Других пользователей пока нет</div>}
            <button className="btn btn--secondary" type="button" onClick={() => setSending(null)}>Отмена</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Linkish({ from }) {
  if (!from) return <span className="muted">Аноним</span>;
  return <a href={`/profile/${from.id}`} style={{ fontWeight: 600 }}>{from.fullName}</a>;
}
