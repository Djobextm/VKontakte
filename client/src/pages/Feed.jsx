import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { useApp } from '../App';
import Composer from '../components/Composer';
import PostCard from '../components/PostCard';
import StoriesRow from '../components/StoriesRow';
import { Link } from 'react-router-dom';

export default function Feed() {
  const [posts, setPosts] = useState(null);
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    api('/feed').then(setPosts).catch(() => setPosts([]));
    api('/friends/suggestions').then(setSuggestions).catch(() => {});
  }, []);

  return (
    <div className="content content--wide">
      <div className="content__main">
        <StoriesRow />
        <Composer onPost={(p) => setPosts((prev) => [p, ...(prev || [])])} />
        {(posts || []).map((p) => (
          <PostCard key={p.id} post={p} onChanged={() => api('/feed').then(setPosts)} />
        ))}
        {posts && posts.length === 0 && (
          <div className="card empty">В ленте пока пусто. Добавьте друзей или подпишитесь на сообщества.</div>
        )}
      </div>
      <aside className="content__aside">
        <div className="card">
          <div className="card__header">Возможные друзья</div>
          <div className="card__body">
            {suggestions.map((u) => (
              <div className="row" key={u.id} style={{ marginBottom: 10 }}>
                <Link to={`/profile/${u.id}`} style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--text)' }}>
                  <img className="avatar" src={u.avatar} style={{ width: 36, height: 36 }} alt="" />
                  <span style={{ fontWeight: 500 }}>{u.fullName}</span>
                </Link>
              </div>
            ))}
            {suggestions.length === 0 && <span className="muted">Пока нет рекомендаций</span>}
            <Link to="/friends">Показать всех</Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
