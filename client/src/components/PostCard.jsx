import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, timeAgo } from '../api';
import Avatar from './Avatar';
import { useApp } from '../App';

function PostAttachments({ attachments }) {
  if (!attachments?.length) return null;
  const single = attachments.length === 1;
  return (
    <div className={`post__attachments${single ? ' post__attachments--single' : ''}`}>
      {attachments.map((a, i) =>
        a.type === 'video' ? (
          <video key={i} src={a.url} controls />
        ) : (
          <img key={i} src={a.url} alt="" loading="lazy" />
        )
      )}
    </div>
  );
}

function Comments({ postId }) {
  const [comments, setComments] = useState(null);
  const [text, setText] = useState('');

  const load = async () => {
    if (comments === null) setComments(await api(`/posts/${postId}/comments`));
  };

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const c = await api(`/posts/${postId}/comments`, { method: 'POST', body: { text } });
    setComments((prev) => [...(prev || []), c]);
    setText('');
  };

  return (
    <div style={{ padding: '0 16px 12px', borderTop: '1px solid var(--divider)', paddingTop: 10 }}>
      {(comments || []).map((c) => (
        <div className="row" key={c.id} style={{ alignItems: 'flex-start', marginBottom: 8 }}>
          <Avatar user={c.author} size={32} />
          <div>
            <Link to={`/profile/${c.author.id}`} style={{ fontWeight: 600, color: 'var(--text)' }}>{c.author.fullName}</Link>
            <div style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div>
            <span className="muted" style={{ fontSize: 12 }}>{timeAgo(c.createdAt)}</span>
          </div>
        </div>
      ))}
      <form onSubmit={send} className="row">
        <input
          style={{ flex: 1, border: '1px solid var(--divider)', borderRadius: 8, padding: '7px 12px', outline: 'none' }}
          placeholder="Написать комментарий…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={load}
        />
        <button className="btn btn--sm" type="submit" disabled={!text.trim()}>Отправить</button>
      </form>
    </div>
  );
}

export default function PostCard({ post, onChanged }) {
  const { me } = useApp();
  const [liked, setLiked] = useState(post.likes?.includes(me.id));
  const [likes, setLikes] = useState(post.likes?.length || 0);
  const [showComments, setShowComments] = useState(false);
  const [removed, setRemoved] = useState(false);

  if (removed) return null;

  const toggleLike = async () => {
    const r = await api(`/posts/${post.id}/like`, { method: 'POST' });
    setLiked(r.liked);
    setLikes(r.likes);
  };

  const repost = async () => {
    await api('/posts', { method: 'POST', body: { text: '', repostOf: post.id, ownerType: 'user', ownerId: me.id } });
    alert('Запись опубликована на вашей стене');
  };

  const remove = async () => {
    if (!confirm('Удалить запись?')) return;
    await api(`/posts/${post.id}`, { method: 'DELETE' });
    setRemoved(true);
    onChanged?.();
  };

  const canDelete = post.author?.id === me.id || post.owner?.id === me.id;

  return (
    <article className="post">
      <div className="post__header">
        <Avatar user={post.author} size={40} isCommunity={post.author?.isCommunity} />
        <div>
          {post.author?.isCommunity ? (
            <Link to={`/community/${post.author.id}`}>{post.author.fullName}</Link>
          ) : (
            <Link to={`/profile/${post.author?.id}`}>{post.author?.fullName}</Link>
          )}
          {post.owner && post.owner.id !== post.author?.id && (
            <div className="muted" style={{ fontSize: 12.5 }}>
              ↪ у {post.owner.isCommunity ? <Link to={`/community/${post.owner.id}`}>{post.owner.fullName}</Link> : <Link to={`/profile/${post.owner.id}`}>{post.owner.fullName}</Link>}
            </div>
          )}
        </div>
        <span className="post__time">{timeAgo(post.createdAt)}</span>
        {canDelete && (
          <button className="post__action" onClick={remove} title="Удалить">🗑</button>
        )}
      </div>
      {post.text && <div className="post__text">{post.text}</div>}
      {post.repostOf && <RepostBanner source={post.repostSource} />}
      <PostAttachments attachments={post.attachments} />
      <div className="post__actions">
        <button className={`post__action${liked ? ' liked' : ''}`} onClick={toggleLike}>
          {liked ? '❤️' : '🤍'} {likes}
        </button>
        <button className="post__action" onClick={() => setShowComments((v) => !v)}>
          💬 {post.comments}
        </button>
        <button className="post__action" onClick={repost}>
          ↪ {post.reposts}
        </button>
        <span className="spacer" />
        <span className="muted" style={{ fontSize: 12.5, padding: '6px 8px' }}>👁 {post.views || ''}</span>
      </div>
      {showComments && <Comments postId={post.id} />}
    </article>
  );
}

function RepostBanner({ source }) {
  if (!source) return <div className="repost-banner"><div className="muted">Репост</div></div>;
  return (
    <div className="repost-banner">
      <div className="row" style={{ marginBottom: 6 }}>
        <Avatar user={source.author} size={28} isCommunity={source.author?.isCommunity} />
        <span style={{ fontWeight: 600, fontSize: 13 }}>{source.author?.fullName || 'Запись'}</span>
        <span className="muted" style={{ fontSize: 12 }}>{timeAgo(source.createdAt)}</span>
      </div>
      {source.text && <div style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>{source.text}</div>}
      <PostAttachments attachments={source.attachments} />
    </div>
  );
}
