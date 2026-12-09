import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../api';
import { useApp } from '../App';
import Composer from '../components/Composer';
import PostCard from '../components/PostCard';
import StoriesRow from '../components/StoriesRow';
import Avatar from '../components/Avatar';
import { IconCake } from '../components/icons';

export default function Feed() {
  const { me } = useApp();
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') || 'all';
  const [posts, setPosts] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [birthdays, setBirthdays] = useState([]);

  useEffect(() => {
    api(`/feed${mode === 'interesting' ? '?mode=interesting' : ''}`).then(setPosts).catch(() => setPosts([]));
  }, [mode]);

  useEffect(() => {
    api('/friends/suggestions').then(setSuggestions).catch(() => {});
    api('/friends/birthdays').then(setBirthdays).catch(() => {});
  }, []);

  return (
    <div className="content content--wide">
      <div className="content__main">
        <StoriesRow />
        <Composer onPost={(p) => setPosts((prev) => [p, ...(prev || [])])} />
        <div className="tabs">
          <button className={`tab${mode === 'all' ? ' active' : ''}`} onClick={() => setParams({})}>Все новости</button>
          <button className={`tab${mode === 'interesting' ? ' active' : ''}`} onClick={() => setParams({ mode: 'interesting' })}>Интересное</button>
        </div>
        {(posts || []).map((p) => (
          <PostCard key={p.id} post={p} onChanged={() => api(`/feed${mode === 'interesting' ? '?mode=interesting' : ''}`).then(setPosts)} />
        ))}
        {posts && posts.length === 0 && (
          <div className="card empty">В ленте пока пусто. Добавьте друзей или подпишитесь на сообщества.</div>
        )}
      </div>
      <aside className="content__aside">
        {birthdays.length > 0 && (
          <div className="card">
            <div className="card__header" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconCake size={16} /> Дни рождения</div>
            <div className="card__body">
              {birthdays.map((b) => (
                <div className="birthday-row" key={b.id}>
                  <Avatar user={b} size={36} />
                  <div style={{ flex: 1 }}>
                    <Link to={`/profile/${b.id}`}>{b.fullName}</Link>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {b.inDays === 0 ? 'сегодня' : b.inDays === 1 ? 'завтра' : `через ${b.inDays} дн.`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="card">
          <div className="card__header">Возможные друзья</div>
          <div className="card__body">
            {suggestions.map((u) => (
              <div className="row" key={u.id} style={{ marginBottom: 10 }}>
                <Link to={`/profile/${u.id}`} style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--text)' }}>
                  <Avatar user={u} size={36} />
                  <span style={{ fontWeight: 500 }}>{u.fullName}</span>
                </Link>
              </div>
            ))}
            {suggestions.length === 0 && <span className="muted">Пока нет рекомендаций</span>}
            <Link to="/friends">Показать всех</Link>
          </div>
        </div>
        <div className="card">
          <div className="card__header">Моя страница</div>
          <div className="card__body">
            <Link to={`/profile/${me.id}`} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Avatar user={me} size={36} />
              <span style={{ fontWeight: 500 }}>{me.fullName}</span>
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
