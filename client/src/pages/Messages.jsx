import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, formatTime, timeAgo } from '../api';
import { connectSocket, getSocket } from '../socket';
import { useApp } from '../App';
import Avatar from '../components/Avatar';

const REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🔥'];

export default function Messages() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { me } = useApp();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);
  const [typing, setTyping] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [files, setFiles] = useState([]);
  const endRef = useRef(null);

  const loadConversations = () => api('/conversations').then(setConversations);

  useEffect(() => {
    loadConversations();
    api('/users').then(setUsers).catch(() => {});
    const socket = connectSocket();
    socket.on('message:new', (m) => {
      if (String(m.conversationId) === id) setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      loadConversations();
    });
    socket.on('message:edit', (m) => setMessages((prev) => prev.map((x) => (x.id === m.id ? m : x))));
    socket.on('message:delete', ({ id: mid }) => setMessages((prev) => prev.filter((x) => x.id !== mid)));
    socket.on('message:react', ({ id: mid, reactions }) =>
      setMessages((prev) => prev.map((x) => (x.id === mid ? { ...x, reactions } : x)))
    );
    return () => {};
  }, []);

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    socket?.emit('join:conversation', Number(id));
    api(`/conversations/${id}/messages`).then(setMessages).catch(() => setMessages([]));
    return () => socket?.emit('leave:conversation', Number(id));
  }, [id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const conv = conversations.find((c) => String(c.id) === id);

  const send = async (e) => {
    e.preventDefault();
    if (!id) return;
    if (editing) {
      await api(`/messages/${editing}`, { method: 'PUT', body: { text } });
      setEditing(null);
      setText('');
      return;
    }
    let attachments = [];
    if (files.length) {
      const fd = new FormData();
      files.forEach((f) => fd.append('photos', f));
      const uploaded = await fetch(`/api/photos/user/${me.id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('svyaz_token')}` },
        body: fd,
      }).then((r) => r.json());
      attachments = uploaded.map((p) => ({ type: 'photo', url: p.url }));
    }
    await api(`/conversations/${id}/messages`, { method: 'POST', body: { text, attachments } });
    setText('');
    setFiles([]);
    setTyping(false);
  };

  const onType = () => {
    const socket = getSocket();
    if (socket && id && !typing) {
      socket.emit('typing', { conversationId: Number(id) });
    }
  };

  useEffect(() => {
    const socket = getSocket();
    const handler = ({ conversationId }) => {
      if (String(conversationId) === id) {
        setTyping(true);
        setTimeout(() => setTyping(false), 2000);
      }
    };
    socket?.on('typing', handler);
    return () => socket?.off('typing', handler);
  }, [id]);

  const startChat = async (userId) => {
    const conv = await api('/conversations', { method: 'POST', body: { userIds: [userId] } });
    setNewChatOpen(false);
    await loadConversations();
    navigate(`/im/${conv.id}`);
  };

  const react = async (mid, emoji) => {
    await api(`/messages/${mid}/react`, { method: 'POST', body: { emoji } });
  };

  const deleteMsg = async (mid) => {
    if (!confirm('Удалить сообщение?')) return;
    await api(`/messages/${mid}`, { method: 'DELETE' });
  };

  return (
    <div className="content" style={{ maxWidth: 1100 }}>
      <div className={`messages-layout${id ? ' open-chat' : ''}`}>
        <div className="dialog-list">
          <div style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontSize: 16 }}>Сообщения</strong>
            <span className="spacer" />
            <button className="btn btn--sm" onClick={() => setNewChatOpen(true)}>+ Создать чат</button>
          </div>
          {conversations.map((c) => (
            <div key={c.id} className={`dialog${String(c.id) === id ? ' active' : ''}`} onClick={() => navigate(`/im/${c.id}`)}>
              <Avatar user={{ avatar: c.avatar, fullName: c.title }} size={48} isCommunity={c.type === 'group'} />
              <div className="dialog__info">
                <div className="dialog__name">
                  <span>{c.title}</span>
                  {c.lastMessage && <time>{timeAgo(c.lastMessage.createdAt)}</time>}
                </div>
                <div className="dialog__preview">
                  {c.lastMessage ? `${c.lastMessage.authorId === me.id ? 'Вы: ' : c.type === 'group' ? c.lastMessage.author?.firstName + ': ' : ''}${c.lastMessage.text || 'Вложение'}` : 'Нет сообщений'}
                </div>
              </div>
              {c.unread > 0 && <span className="dialog__unread">{c.unread}</span>}
            </div>
          ))}
          {conversations.length === 0 && <div className="empty">Нет диалогов</div>}
        </div>

        <div className="chat">
          {!conv ? (
            <div className="empty" style={{ margin: 'auto' }}>
              Выберите диалог<br />
              <button className="btn btn--secondary btn--sm" style={{ marginTop: 12 }} onClick={() => setNewChatOpen(true)}>Начать новый чат</button>
            </div>
          ) : (
            <>
              <div className="chat__header">
                <button className="btn btn--secondary btn--sm" onClick={() => navigate('/im')} style={{ display: 'none' }}>←</button>
                <Avatar user={{ avatar: conv.avatar, fullName: conv.title }} size={40} isCommunity={conv.type === 'group'} />
                <div>
                  <strong>{conv.title}</strong>
                  <div className="muted" style={{ fontSize: 12.5 }}>
                    {conv.type === 'group' ? `Участников: ${conv.members.length}` : conv.members.find((m) => m.id !== me.id)?.isOnline ? 'онлайн' : 'не в сети'}
                  </div>
                </div>
              </div>
              <div className="chat__messages">
                {messages.map((m) => (
                  <div key={m.id} className={`msg${m.authorId === me.id ? ' mine' : ''}`}>
                    {conv.type === 'group' && m.authorId !== me.id && <Avatar user={m.author} size={32} />}
                    <div>
                      <div className="msg__bubble">
                        {conv.type === 'group' && m.authorId !== me.id && (
                          <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>{m.author?.fullName}</div>
                        )}
                        <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
                        {m.attachments?.length > 0 && (
                          <div className="msg__attachments">
                            {m.attachments.map((a, i) =>
                              a.type === 'video' ? <video key={i} src={a.url} controls /> : <img key={i} src={a.url} alt="" />
                            )}
                          </div>
                        )}
                        <div className="msg__reactions">
                          {Object.entries(m.reactions || {}).map(([emoji, arr]) => (
                            <span key={emoji} className="msg__reaction" onClick={() => react(m.id, emoji)}>
                              {emoji} {arr.length}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="msg__meta">
                        <span>{formatTime(m.createdAt)}{m.edited ? ' · изменено' : ''}</span>
                        {m.authorId === me.id && (
                          <>
                            <button className="post__action" style={{ padding: '0 4px', fontSize: 11 }} onClick={() => { setEditing(m.id); setText(m.text); }}>✏️</button>
                            <button className="post__action" style={{ padding: '0 4px', fontSize: 11 }} onClick={() => deleteMsg(m.id)}>🗑</button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
              {typing && <div className="typing">печатает…</div>}
              <form className="chat__input" onSubmit={send}>
                <label className="header__iconbtn" style={{ cursor: 'pointer' }} title="Прикрепить">
                  📎
                  <input type="file" multiple hidden accept="image/*" onChange={(e) => setFiles([...e.target.files])} />
                </label>
                <textarea
                  placeholder="Написать сообщение…"
                  value={text}
                  rows={1}
                  onChange={(e) => setText(e.target.value)}
                  onInput={(e) => {
                    e.target.style.height = 'auto';
                    e.target.style.height = e.target.scrollHeight + 'px';
                  }}
                  onKeyDown={onType}
                />
                <button className="btn" disabled={!text.trim() && files.length === 0}>➤</button>
              </form>
            </>
          )}
        </div>
      </div>

      {newChatOpen && (
        <div className="story-viewer" style={{ background: 'rgba(0,0,0,.4)' }} onClick={() => setNewChatOpen(false)}>
          <div className="card" style={{ width: 420, maxHeight: '80vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="card__header">Кому написать</div>
            {users.filter((u) => u.id !== me.id).map((u) => (
              <div key={u.id} className="dialog" onClick={() => startChat(u.id)}>
                <Avatar user={u} size={44} online={u.isOnline} />
                <div style={{ fontWeight: 600 }}>{u.fullName}</div>
              </div>
            ))}
            {users.length <= 1 && <div className="card__body muted">Зарегистрируйте второй аккаунт в другом окне браузера, чтобы протестировать чат.</div>}
          </div>
        </div>
      )}
    </div>
  );
}
