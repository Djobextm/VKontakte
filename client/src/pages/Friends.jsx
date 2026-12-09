import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import Avatar from '../components/Avatar';
import Verified from '../components/Verified';

export default function Friends() {
  const { tab = 'all' } = useParams();
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [suggestions, setSuggestions] = useState([]);
  const [followers, setFollowers] = useState([]);

  useEffect(() => {
    api('/users/me').then(async (me) => {
      setFriends(await api(`/users/${me.id}/friends`));
      setFollowers(await api(`/users/${me.id}/followers`));
    });
    api('/friends/requests').then(setRequests);
    api('/friends/suggestions').then(setSuggestions);
  }, [tab]);

  const accept = async (id) => {
    await api(`/friends/accept/${id}`);
    const me = await api('/users/me');
    setFriends(await api(`/users/${me.id}/friends`));
    setRequests(await api('/friends/requests'));
  };
  const remove = async (id) => {
    await api(`/friends/remove/${id}`);
    const me = await api('/users/me');
    setFriends(await api(`/users/${me.id}/friends`));
    setRequests(await api('/friends/requests'));
  };

  const UserRow = ({ u, actions }) => (
    <div className="row" style={{ padding: '10px 16px', borderBottom: '1px solid var(--divider)' }}>
      <Link to={`/profile/${u.id}`} style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--text)', flex: 1 }}>
        <Avatar user={u} size={48} online={u.isOnline} />
        <div>
          <div style={{ fontWeight: 600 }}>{u.fullName}{u.verified && <Verified size={14} />}</div>
          <div className="muted" style={{ fontSize: 13 }}>{u.isOnline ? 'онлайн' : ''}{u.city ? ` · ${u.city}` : ''}</div>
        </div>
      </Link>
      <div style={{ display: 'flex', gap: 6 }}>{actions}</div>
    </div>
  );

  return (
    <div className="content">
      <div className="tabs">
        <Link to="/friends"><button className={`tab${tab === 'all' ? ' active' : ''}`}>Все друзья · {friends.length}</button></Link>
        <Link to="/friends/followers"><button className={`tab${tab === 'followers' ? ' active' : ''}`}>Подписчики · {followers.length}</button></Link>
      </div>

      {tab === 'followers' ? (
        <div className="card">
          <div className="card__header">Подписчики <span className="muted">{followers.length}</span></div>
          {followers.map((u) => (
            <UserRow key={u.id} u={u} actions={
              <button className="btn btn--sm" onClick={async () => { await api(`/friends/request/${u.id}`); }}>Добавить в друзья</button>
            } />
          ))}
          {followers.length === 0 && <div className="empty">Подписчиков пока нет</div>}
        </div>
      ) : (
        <>
          <div className="card">
            <div className="card__header">Друзья <span className="muted">{friends.length}</span></div>
            {friends.map((u) => (
              <UserRow key={u.id} u={u} actions={
                <>
                  <Link className="btn btn--secondary btn--sm" to="/im">Написать</Link>
                  <button className="btn btn--secondary btn--sm" onClick={() => remove(u.id)}>Удалить</button>
                </>
              } />
            ))}
            {friends.length === 0 && <div className="empty">Пока никого</div>}
          </div>

          <div className="card">
            <div className="card__header">Заявки в друзья <span className="muted">{requests.incoming.length}</span></div>
            {requests.incoming.map((u) => (
              <UserRow key={u.id} u={u} actions={
                <>
                  <button className="btn btn--sm" onClick={() => accept(u.id)}>Принять</button>
                  <button className="btn btn--secondary btn--sm" onClick={() => remove(u.id)}>Отклонить</button>
                </>
              } />
            ))}
            {requests.incoming.length === 0 && <div className="card__body muted">Новых заявок нет</div>}
          </div>

          <div className="card">
            <div className="card__header">Возможные друзья</div>
            {suggestions.map((u) => (
              <UserRow key={u.id} u={u} actions={
                <button className="btn btn--sm" onClick={async () => { await api(`/friends/request/${u.id}`); setSuggestions((s) => s.filter((x) => x.id !== u.id)); }}>
                  Добавить
                </button>
              } />
            ))}
            {suggestions.length === 0 && <div className="card__body muted">Рекомендаций нет</div>}
          </div>
        </>
      )}
    </div>
  );
}
