import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';
import Composer from '../components/Composer';
import PostCard from '../components/PostCard';

export default function CommunityPage() {
  const { id } = useParams();
  const { me } = useApp();
  const [community, setCommunity] = useState(null);
  const [posts, setPosts] = useState([]);

  const load = async () => {
    const c = await api(`/communities/${id}`);
    setCommunity(c);
    setPosts(await api(`/wall/community/${id}`));
  };

  useEffect(() => { load().catch(console.error); }, [id]);

  if (!community) return <div className="content empty">Загрузка…</div>;

  const typeLabel = { group: 'Группа', page: 'Публичная страница', event: 'Событие' };

  const join = async () => { await api(`/communities/${id}/join`); load(); };
  const leave = async () => { await api(`/communities/${id}/leave`); load(); };

  return (
    <div className="content">
      <div className="profile-cover">
        <div className="profile-cover__top" />
        <div className="profile-cover__info">
          <Avatar user={{ avatar: community.avatar, fullName: community.name }} size={112} isCommunity />
          <div style={{ flex: 1, paddingBottom: 8 }}>
            <div className="profile-name">{community.name}</div>
            <div className="muted">{typeLabel[community.type]} · {community.membersCount} участников</div>
            {community.description && <div style={{ marginTop: 4 }}>{community.description}</div>}
          </div>
          <div style={{ paddingBottom: 12 }}>
            {community.isMember ? (
              <button className="btn btn--secondary" onClick={leave}>Вы участник · выйти</button>
            ) : (
              <button className="btn" onClick={join}>Подписаться</button>
            )}
          </div>
        </div>
      </div>

      {community.isMember && (
        <Composer
          onPost={(p) => setPosts((prev) => [p, ...prev])}
          ownerId={community.id}
          ownerType="community"
          placeholder={`Написать в «${community.name}»…`}
        />
      )}

      {posts.map((p) => <PostCard key={p.id} post={p} onChanged={load} />)}
      {posts.length === 0 && <div className="card empty">В сообществе пока нет записей</div>}
    </div>
  );
}
