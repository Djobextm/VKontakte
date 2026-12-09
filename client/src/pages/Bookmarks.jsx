import React, { useEffect, useState } from 'react';
import { api } from '../api';
import PostCard from '../components/PostCard';

export default function Bookmarks() {
  const [posts, setPosts] = useState(null);
  useEffect(() => { api('/bookmarks').then(setPosts).catch(() => setPosts([])); }, []);
  return (
    <div className="content">
      <h2 style={{ marginBottom: 12 }}>Закладки</h2>
      {(posts || []).map((p) => (
        <PostCard key={p.id} post={p} onChanged={() => api('/bookmarks').then(setPosts)} />
      ))}
      {posts && posts.length === 0 && (
        <div className="card empty">Здесь появятся записи, которые вы оценили. Нажмите ❤️ под любой записью.</div>
      )}
    </div>
  );
}
