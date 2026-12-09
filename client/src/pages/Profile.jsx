import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, timeAgo } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';
import Composer from '../components/Composer';
import PostCard from '../components/PostCard';

export default function Profile() {
  const { id } = useParams();
  const { me, refresh } = useApp();
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [friends, setFriends] = useState([]);
  const [tab, setTab] = useState('wall');
  const isMe = Number(id) === me.id;

  const load = async () => {
    const u = await api(`/users/${id}`);
    setUser(u);
    setPosts(await api(`/wall/user/${id}`));
    setFriends(await api(`/users/${id}/friends`));
  };

  useEffect(() => {
    load().catch(console.error);
  }, [id]);

  if (!user) return <div className="content empty">Загрузка…</div>;

  const addFriend = async () => {
    await api(`/friends/request/${id}`);
    load();
  };
  const acceptFriend = async () => {
    await api(`/friends/accept/${id}`);
    load();
  };
  const removeFriend = async () => {
    if (!confirm('Удалить из друзей?')) return;
    await api(`/friends/remove/${id}`);
    load();
  };
  const writeMessage = async () => {
    const conv = await api('/conversations', { method: 'POST', body: { userIds: [user.id] } });
    window.location.href = `/im/${conv.id}`;
  };

  const action = isMe ? null : user.isFriend ? (
    <button className="btn btn--secondary" onClick={removeFriend}>У вас в друзьях · удалить</button>
  ) : user.requestReceived ? (
    <button className="btn" onClick={acceptFriend}>Принять заявку</button>
  ) : user.requestSent ? (
    <button className="btn btn--secondary" disabled>Заявка отправлена</button>
  ) : (
    <button className="btn" onClick={addFriend}>Добавить в друзья</button>
  );

  return (
    <div className="content">
      <div className="profile-cover">
        <div className="profile-cover__top" />
        <div className="profile-cover__info">
          <Avatar user={user} size={112} online={user.isOnline} />
          <div style={{ flex: 1, paddingBottom: 8 }}>
            <div className="profile-name">{user.fullName}</div>
            {user.status && <div className="muted">{user.status}</div>}
            <div className="muted" style={{ fontSize: 13 }}>
              {user.isOnline ? 'онлайн' : user.lastSeen ? `был(а) ${timeAgo(user.lastSeen)} назад` : ''}
              {user.city ? ` · ${user.city}` : ''}
            </div>
          </div>
          <div style={{ paddingBottom: 12, display: 'flex', gap: 8 }}>
            {action}
            {!isMe && <button className="btn btn--secondary" onClick={writeMessage}>Написать</button>}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card__header">Информация</div>
        <div className="card__body">
          {user.bio && <div style={{ marginBottom: 6 }}>{user.bio}</div>}
          {user.birthday && <div><span className="muted">День рождения:</span> {user.birthday}</div>}
          {user.city && <div><span className="muted">Город:</span> {user.city}</div>}
          {!user.bio && !user.birthday && !user.city && !isMe && <span className="muted">Информация скрыта</span>}
          {isMe && <Link to="/settings">Редактировать профиль</Link>}
        </div>
      </div>

      <div className="card">
        <div className="card__header">
          Друзья <span className="muted">{user.friendsCount}</span>
        </div>
        <div className="card__body">
          <div className="grid-users">
            {friends.slice(0, 6).map((f) => (
              <Link key={f.id} to={`/profile/${f.id}`} style={{ color: 'var(--text)' }}>
                <Avatar user={f} size={96} online={f.isOnline} />
                <div style={{ fontSize: 13, marginTop: 4 }}>{f.firstName}<br />{f.lastName}</div>
              </Link>
            ))}
            {friends.length === 0 && <span className="muted">Друзей пока нет</span>}
          </div>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab${tab === 'wall' ? ' active' : ''}`} onClick={() => setTab('wall')}>Стена</button>
        <button className={`tab${tab === 'photos' ? ' active' : ''}`} onClick={() => (window.location.href = `/photos/user/${id}`)}>Фотографии</button>
      </div>

      {isMe && <Composer onPost={(p) => setPosts((prev) => [p, ...prev])} />}

      {posts.map((p) => (
        <PostCard key={p.id} post={p} onChanged={load} />
      ))}
      {posts.length === 0 && <div className="card empty">Записей пока нет</div>}
    </div>
  );
}
