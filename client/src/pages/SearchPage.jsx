import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../api';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import Verified from '../components/Verified';

export default function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const [results, setResults] = useState({ users: [], communities: [], posts: [] });

  useEffect(() => {
    if (!q) return;
    api(`/search?q=${encodeURIComponent(q)}`).then(setResults);
  }, [q]);

  return (
    <div className="content">
      <h2 style={{ marginBottom: 16 }}>Результаты поиска: «{q}»</h2>

      {results.users.length > 0 && (
        <div className="card">
          <div className="card__header">Люди</div>
          {results.users.map((u) => (
            <Link key={u.id} to={`/profile/${u.id}`} className="row" style={{ padding: '10px 16px', color: 'var(--text)', borderBottom: '1px solid var(--divider)' }}>
              <Avatar user={u} size={44} online={u.isOnline} />
              <div style={{ fontWeight: 600 }}>{u.fullName}{u.verified && <Verified size={14} />}</div>
            </Link>
          ))}
        </div>
      )}

      {results.communities.length > 0 && (
        <div className="card">
          <div className="card__header">Сообщества</div>
          {results.communities.map((c) => (
            <Link key={c.id} to={`/community/${c.id}`} className="row" style={{ padding: '10px 16px', color: 'var(--text)', borderBottom: '1px solid var(--divider)' }}>
              <Avatar user={{ avatar: c.avatar, fullName: c.name }} size={44} isCommunity />
              <div style={{ fontWeight: 600 }}>{c.name}{c.verified && <Verified size={14} />}</div>
            </Link>
          ))}
        </div>
      )}

      {results.posts.length > 0 && (
        <div>
          {results.posts.map((p) => <PostCard key={p.id} post={p} />)}
        </div>
      )}

      {q && results.users.length === 0 && results.communities.length === 0 && results.posts.length === 0 && (
        <div className="card empty">Ничего не найдено</div>
      )}
    </div>
  );
}
