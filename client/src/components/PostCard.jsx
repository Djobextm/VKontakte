import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, timeAgo } from '../api';
import Avatar from './Avatar';
import { IconHeart, IconComment, IconPin, IconTrash, IconFlag, IconEye, IconPoll, IconReply } from './icons';
import Verified from './Verified';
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

function Poll({ post }) {
  const { me } = useApp();
  const [poll, setPoll] = useState(post.poll);
  const votedIndex = poll.options.findIndex((o) => o.votes.includes(me.id));
  const total = poll.options.reduce((s, o) => s + o.votes.length, 0);

  const vote = async (idx) => {
    if (votedIndex !== -1) return;
    const r = await api(`/polls/${post.id}/vote`, { method: 'POST', body: { optionIndex: idx } });
    setPoll(r.poll);
  };

  return (
    <div className="poll">
      <div className="poll__question"><IconPoll size={15} /> {poll.question}</div>
      {poll.options.map((o, i) => {
        const pct = total ? Math.round((o.votes.length / total) * 100) : 0;
        return (
          <div key={i} className="poll__option" onClick={() => vote(i)}>
            {votedIndex !== -1 && <div className="poll__bar" style={{ width: `${pct}%` }} />}
            <span>{votedIndex === i ? '✅' : '⬜'} {o.text}</span>
            {votedIndex !== -1 && <span className="poll__votes">{pct}% · {o.votes.length}</span>}
          </div>
        );
      })}
      <div className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>
        Проголосовало: {total}{votedIndex === -1 ? ' · нажмите на вариант, чтобы проголосовать' : ''}
      </div>
    </div>
  );
}

function Comments({ post }) {
  const { me } = useApp();
  const [comments, setComments] = useState(null);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);

  const load = async () => {
    if (comments === null) setComments(await api(`/posts/${post.id}/comments`));
  };

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const c = await api(`/posts/${post.id}/comments`, { method: 'POST', body: { text, replyTo: replyTo?.id || null } });
    setComments((prev) => [...(prev || []), c]);
    setText('');
    setReplyTo(null);
  };

  const likeComment = async (cid) => {
    const r = await api(`/comments/${cid}/like`, { method: 'POST' });
    setComments((prev) => prev.map((c) => (c.id === cid ? { ...c, likesCount: r.likes, liked: r.liked } : c)));
  };

  return (
    <div style={{ padding: '0 16px 12px', borderTop: '1px solid var(--divider)', paddingTop: 10 }}>
      {(comments || []).map((c) => (
        <div className="row" key={c.id} style={{ alignItems: 'flex-start', marginBottom: 8 }}>
          <Avatar user={c.author} size={32} />
          <div style={{ flex: 1 }}>
            <Link to={`/profile/${c.author.id}`} style={{ fontWeight: 600, color: 'var(--text)' }}>{c.author.fullName}{c.author.verified && <Verified size={14} />}</Link>
            {c.replyToAuthor && (
              <div className="muted" style={{ fontSize: 12 }}>
                ↪ в ответ <Link to={`/profile/${c.replyToAuthor.id}`}>{c.replyToAuthor.fullName}</Link>
              </div>
            )}
            <div style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div>
            <div className="row" style={{ gap: 8 }}>
              <span className="muted" style={{ fontSize: 12 }}>{timeAgo(c.createdAt)}</span>
              <button className="post__action" style={{ padding: '0 4px', fontSize: 11.5, color: c.liked ? 'var(--danger)' : undefined }} onClick={() => likeComment(c.id)}>
                <IconHeart liked={c.liked} size={14} /> {c.likesCount ?? c.likes?.length ?? 0}
              </button>
              <button className="post__action" style={{ padding: '0 4px', fontSize: 11.5 }} onClick={() => setReplyTo(c)}>Ответить</button>
            </div>
          </div>
        </div>
      ))}
      {replyTo && (
        <div className="chat__notice">
          Ответ для {replyTo.author.fullName}: «{replyTo.text.slice(0, 40)}»
          <button className="post__action" onClick={() => setReplyTo(null)}>×</button>
        </div>
      )}
      <form onSubmit={send} className="row">
        <input
          style={{ flex: 1, border: '1px solid var(--divider)', borderRadius: 8, padding: '7px 12px', outline: 'none', background: 'var(--card)', color: 'var(--text)' }}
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
  const [pinned, setPinned] = useState(!!post.pinned);
  const [views, setViews] = useState(post.views || 0);
  const [showComments, setShowComments] = useState(false);
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    api(`/posts/${post.id}/view`, { method: 'POST' })
      .then((r) => setViews(r.views))
      .catch(() => {});
  }, [post.id]);

  if (removed) return null;

  const toggleLike = async () => {
    const r = await api(`/posts/${post.id}/like`, { method: 'POST' });
    setLiked(r.liked);
    setLikes(r.likes);
  };

  const togglePin = async () => {
    const r = await api(`/posts/${post.id}/pin`, { method: 'POST' });
    setPinned(r.pinned);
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

  const reportPost = async () => {
    const reason = window.prompt('Укажите причину жалобы на запись:', '');
    if (reason === null) return;
    try {
      await api('/reports', { method: 'POST', body: { targetType: 'post', targetId: post.id, reason } });
      window.alert('Жалоба отправлена администрации');
    } catch (e) {
      window.alert(e.message);
    }
  };

  const canManage = post.author?.id === me.id || post.owner?.id === me.id || (post.owner?.isCommunity && post.myRole === 'admin');

  return (
    <article className="post">
      <div className="post__header">
        <Avatar user={post.author} size={40} isCommunity={post.author?.isCommunity} />
        <div>
          {post.author?.isCommunity ? (
            <Link to={`/community/${post.author.id}`}>{post.author.fullName}{post.author.verified && <Verified size={16} />}</Link>
          ) : (
            <Link to={`/profile/${post.author?.id}`}>{post.author?.fullName}{post.author?.verified && <Verified size={16} />}</Link>
          )}
          {post.owner && post.owner.id !== post.author?.id && (
            <div className="muted" style={{ fontSize: 12.5 }}>
              ↪ у {post.owner.isCommunity ? <Link to={`/community/${post.owner.id}`}>{post.owner.fullName}</Link> : <Link to={`/profile/${post.owner.id}`}>{post.owner.fullName}</Link>}
            </div>
          )}
          {pinned && <div className="pin-badge"><IconPin size={13} /> Закреплённая запись</div>}
        </div>
        <span className="post__time">{timeAgo(post.createdAt)}</span>
        {canManage && (
          <>
            <button className="post__action" onClick={togglePin} title={pinned ? 'Открепить' : 'Закрепить'}><IconPin size={15} /></button>
            <button className="post__action" onClick={remove} title="Удалить"><IconTrash size={15} /></button>
          </>
        )}
      </div>
      {post.text && <div className="post__text">{post.text}</div>}
      {post.repostOf && <RepostBanner source={post.repostSource} />}
      {post.poll && <Poll post={post} />}
      <PostAttachments attachments={post.attachments} />
      <div className="post__actions">
        <button className={`post__action${liked ? ' liked' : ''}`} onClick={toggleLike}>
          <IconHeart liked={liked} /> {likes}
        </button>
        <button className="post__action" onClick={() => setShowComments((v) => !v)}>
          <IconComment /> {post.comments}
        </button>
        <button className="post__action" onClick={repost}>
          <IconReply size={13} /> {post.reposts}
        </button>
        {!canManage && post.author?.id !== me.id && (
          <button className="post__action" onClick={reportPost} title="Пожаловаться"><IconFlag size={15} /></button>
        )}
        <span className="spacer" />
        <span className="muted" style={{ fontSize: 12.5, padding: '6px 8px', display: 'inline-flex', alignItems: 'center', gap: 4 }}><IconEye size={13} /> {views}</span>
      </div>
      {showComments && <Comments post={post} />}
    </article>
  );
}

function RepostBanner({ source }) {
  if (!source) return <div className="repost-banner"><div className="muted">Репост</div></div>;
  return (
    <div className="repost-banner">
      <div className="row" style={{ marginBottom: 6 }}>
        <Avatar user={source.author} size={28} isCommunity={source.author?.isCommunity} />
        <span style={{ fontWeight: 600, fontSize: 13 }}>{source.author?.fullName || 'Запись'}{source.author?.verified && <Verified size={14} />}</span>
        <span className="muted" style={{ fontSize: 12 }}>{timeAgo(source.createdAt)}</span>
      </div>
      {source.text && <div style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>{source.text}</div>}
      <PostAttachments attachments={source.attachments} />
    </div>
  );
}
