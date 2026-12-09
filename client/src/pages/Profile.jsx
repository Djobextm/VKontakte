import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, timeAgo } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';
import Composer from '../components/Composer';
import PostCard from '../components/PostCard';
import Verified from '../components/Verified';
import { IconGift, IconFlag } from '../components/icons';
import { DeletedProfilePage, BlockedProfilePage } from '../components/AccountGate';

const calcAge = (b) => {
  const m = String(b || '').match(/(\d{2})\.(\d{2})\.(\d{4})/);
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  const diff = Date.now() - d.getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
};
const plural = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'год' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'года' : 'лет');

export default function Profile() {
  const { id } = useParams();
  const { me, refresh } = useApp();
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [friends, setFriends] = useState([]);
  const [gifts, setGifts] = useState([]);
  const [giftModal, setGiftModal] = useState(false);
  const [catalog, setCatalog] = useState([]);
  const isMe = Number(id) === me.id;

  const load = async () => {
    const u = await api(`/users/${id}`);
    setUser(u);
    setPosts(await api(`/wall/user/${id}`));
    setFriends(await api(`/users/${id}/friends`));
    api(`/gifts/${id}`).then(setGifts).catch(() => {});
  };

  useEffect(() => {
    load().catch(console.error);
  }, [id]);

  useEffect(() => {
    if (giftModal) api('/gifts/catalog').then(setCatalog);
  }, [giftModal]);

  if (!user) return <div className="content empty">Загрузка…</div>;

  const addFriend = async () => { await api(`/friends/request/${id}`); load(); };
  const acceptFriend = async () => { await api(`/friends/accept/${id}`); load(); };
  const removeFriend = async () => {
    if (!confirm('Удалить из друзей?')) return;
    await api(`/friends/remove/${id}`); load();
  };
  const follow = async () => { await api(`/users/${id}/follow`); load(); };
  const unfollow = async () => { await api(`/users/${id}/unfollow`); load(); };
  const blockUser = async () => {
    if (!confirm('Заблокировать пользователя? Он не сможет вам писать.')) return;
    await api(`/users/${id}/block`); alert('Пользователь заблокирован'); load();
  };
  const unblockUser = async () => { await api(`/users/${id}/unblock`); load(); };
  const writeMessage = async () => {
    const conv = await api('/conversations', { method: 'POST', body: { userIds: [user.id] } });
    window.location.href = `/im/${conv.id}`;
  };

  const reportUser = async () => {
    const reason = window.prompt('Укажите причину жалобы на страницу:', '');
    if (reason === null) return;
    try {
      await api('/reports', { method: 'POST', body: { targetType: 'user', targetId: user.id, reason } });
      window.alert('Жалоба отправлена администрации');
    } catch (e) {
      window.alert(e.message);
    }
  };
  const sendGift = async (giftId) => {
    await api('/gifts/send', { method: 'POST', body: { userId: user.id, giftId } });
    setGiftModal(false);
    alert('Подарок отправлен!');
    load();
  };

  const age = calcAge(user.birthday);

  const action = isMe ? null : user.isFriend ? (
    <button className="btn btn--secondary" onClick={removeFriend}>У вас в друзьях · удалить</button>
  ) : user.requestReceived ? (
    <button className="btn" onClick={acceptFriend}>Принять заявку</button>
  ) : user.requestSent ? (
    <button className="btn btn--secondary" disabled>Заявка отправлена</button>
  ) : (
    <button className="btn" onClick={addFriend}>Добавить в друзья</button>
  );

  const infoRows = [
    ['Полная информация', user.bio, null],
    ['День рождения', user.birthday, age ? `${age} ${plural(age)}` : null],
    ['Город', user.city, null],
    ['Интересы', user.interests, null],
    ['Любимая музыка', user.favMusic, null],
    ['Любимые фильмы', user.favFilms, null],
    ['Любимые книги', user.favBooks, null],
    ['Деятельность', user.activities, null],
    ['Образование', user.education, null],
    ['Карьера', user.career, null],
    ['Веб-сайт', user.website, user.website ? <a href={user.website} target="_blank" rel="noreferrer">{user.website}</a> : null],
  ].filter(([, v]) => v);

  if (user.deleted) return <DeletedProfilePage />;
  if (user.blocked) return <BlockedProfilePage user={user} />;

  return (
    <div className="content">
      <div className="profile-cover">
        <div className="profile-cover__top" />
        <div className="profile-cover__info">
          <Avatar user={user} size={112} online={user.isOnline} />
          <div style={{ flex: 1, paddingBottom: 8 }}>
            <div className="profile-name">{user.fullName}{user.verified && <Verified size={20} />}</div>
            {user.status && <div className="muted">{user.status}</div>}
            <div className="muted" style={{ fontSize: 13 }}>
              {user.isOnline ? 'онлайн' : user.lastSeen ? `был(а) ${timeAgo(user.lastSeen)} назад` : ''}
              {user.city ? ` · ${user.city}` : ''}
            </div>
          </div>
          <div style={{ paddingBottom: 12, display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {action}
            {!isMe && <button className="btn btn--secondary" onClick={writeMessage}>Написать</button>}
            {!isMe && <button className="btn btn--secondary" onClick={() => setGiftModal(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IconGift size={15} /> Подарок</button>}
            {!isMe && !user.iFollow && <button className="btn btn--secondary" onClick={follow}>Подписаться</button>}
            {!isMe && user.iFollow && <button className="btn btn--secondary" onClick={unfollow}>Отписаться</button>}
            {!isMe && (user.blockedByMe ? (
              <button className="btn btn--secondary" onClick={unblockUser}>Разблокировать</button>
            ) : (
              <button className="btn btn--secondary" onClick={blockUser}>Заблокировать</button>
            ))}
            {!isMe && <button className="btn btn--secondary" onClick={reportUser} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IconFlag size={14} /> Пожаловаться</button>}
          </div>
        </div>
      </div>

      {user.restricted && (
        <div className="card empty">Профиль ограничен: пользователь разрешает просмотр подробностей только друзьям</div>
      )}

      {gifts.length > 0 && (
        <div className="card">
          <div className="card__header">Подарки <span className="muted">{gifts.length}</span></div>
          <div className="gifts-row">
            {gifts.map((g) => (
              <div className="gift-card" key={g.id} title={`${g.name} — от ${g.from?.fullName || 'анонима'}`}>
                <div className="gift-emoji">{g.emoji}</div>
                <div className="gift-name">{g.from?.firstName || 'Аноним'}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card__header">Информация</div>
        <div className="card__body">
          {infoRows.length === 0 && !isMe && <span className="muted">Информация скрыта</span>}
          {infoRows.map(([label, v, extra]) => (
            <div key={label} style={{ marginBottom: 6 }}>
              <span className="muted">{label}:</span> {extra || v}
            </div>
          ))}
          {isMe && <Link to="/settings">Редактировать профиль</Link>}
        </div>
      </div>

      <div className="card">
        <div className="card__header">
          Друзья <span className="muted">{user.friendsCount}</span>
          <span className="muted" style={{ fontSize: 13 }}>· подписчиков: {user.followersCount}</span>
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

      {isMe && <Composer onPost={(p) => setPosts((prev) => [p, ...prev])} />}

      {posts.map((p) => (
        <PostCard key={p.id} post={p} onChanged={load} />
      ))}
      {posts.length === 0 && <div className="card empty">Записей пока нет</div>}

      {giftModal && (
        <div className="story-viewer" style={{ background: 'rgba(0,0,0,.4)' }} onClick={() => setGiftModal(false)}>
          <div className="card" style={{ width: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="card__header">Выберите подарок для {user.firstName}</div>
            <div className="gifts-row">
              {catalog.map((g) => (
                <div key={g.id} className="gift-card" onClick={() => sendGift(g.id)}>
                  <div className="gift-emoji">{g.emoji}</div>
                  <div className="gift-name">{g.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
