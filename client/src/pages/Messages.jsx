import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, formatTime, timeAgo } from '../api';
import { connectSocket, getSocket } from '../socket';
import { useApp } from '../App';
import Avatar from '../components/Avatar';
import Verified from '../components/Verified';
import { IconLock, IconPin, IconBell, IconBellOff, IconHeart, IconReply, IconForward, IconEdit, IconTrash, IconSmile, IconAttach, IconMic, IconSend, IconDoc } from '../components/icons';
import { getConvKey, encryptText, decryptText, hasKeys } from '../crypto';

const REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🔥'];
const EMOJIS = ['😀', '😂', '😍', '😎', '🤔', '😢', '😡', '👍', '👎', '🙏', '🔥', '🎉', '❤️', '💔', '😊', '😴', '🤗', '🤝', '✌️', '💪', '🎁', '☕', '🚀', '⭐', '🐱', '🐶', '🍕', '⚽', '❄️', '☀️', '🌙', '💯'];

const ENC_PLACEHOLDER = 'Зашифрованное сообщение';

const uploadFile = async (field, file) => {
  const fd = new FormData();
  fd.append(field, file);
  const res = await fetch(`/api/docs`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${localStorage.getItem('svyaz_token')}` },
    body: fd,
  });
  return res.json();
};

export default function Messages() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { me, refreshBadges } = useApp();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);
  const [typing, setTyping] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [forwarding, setForwarding] = useState(null);
  const [users, setUsers] = useState([]);
  const [files, setFiles] = useState([]);
  const [replyTo, setReplyTo] = useState(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [previews, setPreviews] = useState({});
  const [view, setView] = useState([]);
  const endRef = useRef(null);
  const recorderRef = useRef(null);
  const fileInputRef = useRef(null);

  const loadConversations = () => api('/conversations').then(setConversations);

  useEffect(() => {
    loadConversations();
    api('/users').then(setUsers).catch(() => {});
    const socket = connectSocket();
    socket.on('message:new', (m) => {
      if (String(m.conversationId) === id) setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      loadConversations();
      refreshBadges();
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

  useEffect(() => {
    let alive = true;
    (async () => {
      const key = conv ? await getConvKey(conv, me.id) : null;
      const decrypted = await Promise.all(
        messages.map(async (m) => {
          if (!m.encrypted || !m.iv) return { ...m, text: m.text || '', _plain: m.text || '' };
          if (!key) return { ...m, text: ENC_PLACEHOLDER, _plain: null };
          const pt = await decryptText(key, m.text, m.iv);
          return { ...m, text: pt ?? ENC_PLACEHOLDER, _plain: pt ?? null };
        })
      );
      const withFwd = await Promise.all(
        decrypted.map(async (m) => {
          if (m.forwarded && m.forwarded.iv && key) {
            const pt = await decryptText(key, m.forwarded.text, m.forwarded.iv);
            return { ...m, forwarded: { ...m.forwarded, text: pt ?? ENC_PLACEHOLDER } };
          }
          return m;
        })
      );
      const result = await Promise.all(
        withFwd.map(async (m) => {
          if (m.replyTo && m.replyTo.iv && key) {
            const pt = await decryptText(key, m.replyTo.text, m.replyTo.iv);
            return { ...m, replyTo: { ...m.replyTo, text: pt ?? ENC_PLACEHOLDER } };
          }
          return m;
        })
      );
      if (alive) setView(result);
    })();
    return () => {
      alive = false;
    };
  }, [messages, conv, me.id]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const out = {};
      for (const c of conversations) {
        const lm = c.lastMessage;
        if (!lm || !lm.encrypted || !lm.iv || previews[c.id] !== undefined) continue;
        const key = await getConvKey(c, me.id);
        out[c.id] = key ? (await decryptText(key, lm.text, lm.iv)) || ENC_PLACEHOLDER : ENC_PLACEHOLDER;
      }
      if (alive && Object.keys(out).length) setPreviews((p) => ({ ...p, ...out }));
    })();
    return () => {
      alive = false;
    };
  }, [conversations]);

  const send = async (e) => {
    e.preventDefault();
    if (!id) return;
    if (editing) {
      const key = conv ? await getConvKey(conv, me.id) : null;
      if (key) {
        const ct = await encryptText(key, text);
        await api(`/messages/${editing}`, { method: 'PUT', body: { ...ct, encrypted: true } });
      } else {
        await api(`/messages/${editing}`, { method: 'PUT', body: { text } });
      }
      setEditing(null);
      setText('');
      return;
    }
    let attachments = [];
    if (files.length) {
      for (const f of files) {
        if (f.type.startsWith('image/')) {
          const doc = await uploadFile('doc', f);
          attachments.push({ type: 'photo', url: doc.url });
        } else {
          const doc = await uploadFile('doc', f);
          attachments.push({ type: 'doc', url: doc.url, title: doc.title });
        }
      }
    }
    const key = conv ? await getConvKey(conv, me.id) : null;
    let bodyText = text;
    let iv = null;
    let encrypted = false;
    if (key && text) {
      const ct = await encryptText(key, text);
      bodyText = ct.text;
      iv = ct.iv;
      encrypted = true;
    }
    let fwd = null;
    if (forwarding) {
      fwd = { authorId: forwarding.authorId, text: forwarding.text || '', createdAt: forwarding.createdAt, attachments: forwarding.attachments };
      if (key && fwd.text) {
        const ct = await encryptText(key, fwd.text);
        fwd = { ...fwd, text: ct.text, iv: ct.iv };
      }
    }
    await api(`/conversations/${id}/messages`, {
      method: 'POST',
      body: { text: bodyText, iv, encrypted, attachments, replyTo: replyTo?.id || null, forwarded: fwd },
    });
    setText('');
    setFiles([]);
    setReplyTo(null);
    setForwarding(null);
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

  const toggleSetting = async (key) => {
    await api(`/conversations/${id}/settings`, { method: 'PUT', body: { [key]: !conv[key] } });
    loadConversations();
  };

  const runSearch = async (q) => {
    setSearchQ(q);
    if (!q.trim()) return setSearchResults(null);
    const r = await api(`/messages/search?q=${encodeURIComponent(q)}`);
    setSearchResults(r);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const doc = await uploadFile('doc', new File([blob], 'voice.webm', { type: 'audio/webm' }));
        await api(`/conversations/${id}/messages`, {
          method: 'POST',
          body: { text: '', attachments: [{ type: 'voice', url: doc.url }] },
        });
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
    } catch (e) {
      alert('Микрофон недоступен');
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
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
          <div style={{ padding: '0 12px 10px' }}>
            <input
              className="header__search"
              style={{ width: '100%' }}
              placeholder="Поиск по сообщениям…"
              value={searchQ}
              onChange={(e) => runSearch(e.target.value)}
            />
          </div>
          {searchResults && (
            <div style={{ padding: '0 12px 8px' }}>
              <div className="muted" style={{ fontSize: 12, padding: '4px 2px' }}>Найдено: {searchResults.length}</div>
              {searchResults.map((m) => (
                <div key={m.id} className="dialog" onClick={() => { setSearchResults(null); setSearchQ(''); navigate(`/im/${m.conversationId}`); }}>
                  <div className="dialog__info">
                    <div className="dialog__name"><span>{m.conversationTitle}</span></div>
                    <div className="dialog__preview">{m.text}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {conversations.map((c) => (
            <div key={c.id} className={`dialog${String(c.id) === id ? ' active' : ''}`} onClick={() => navigate(`/im/${c.id}`)}>
              <Avatar user={{ avatar: c.avatar, fullName: c.title }} size={48} isCommunity={c.type === 'group'} />
              <div className="dialog__info">
                <div className="dialog__name">
                  <span>{c.pinned && <IconPin size={12} />}{c.muted && <IconBellOff size={12} />}{c.title}</span>
                  {c.lastMessage && <time>{timeAgo(c.lastMessage.createdAt)}</time>}
                </div>
                <div className="dialog__preview">
                  {c.lastMessage
                    ? `${c.lastMessage.authorId === me.id ? 'Вы: ' : c.type === 'group' ? c.lastMessage.author?.firstName + ': ' : ''}${
                        c.lastMessage.encrypted ? previews[c.id] ?? ENC_PLACEHOLDER : c.lastMessage.text || 'Вложение'
                      }`
                    : 'Нет сообщений'}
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
                <Avatar user={{ avatar: conv.avatar, fullName: conv.title }} size={40} isCommunity={conv.type === 'group'} />
                <div>
                  <strong>{conv.title}{hasKeys() && <IconLock size={12} className="chat__lock" />}</strong>
                  <div className="muted" style={{ fontSize: 12.5 }}>
                    {conv.type === 'group' ? `Участников: ${conv.members.length}` : conv.members.find((m) => m.id !== me.id)?.isOnline ? 'онлайн' : 'не в сети'}
                  </div>
                </div>
                <span className="spacer" />
                <button className="post__action" onClick={() => toggleSetting('pinned')} title="Закрепить диалог">
                  <IconPin size={15} />
                </button>
                <button className="post__action" onClick={() => toggleSetting('muted')} title="Без звука">
                  {conv.muted ? <IconBellOff size={15} /> : <IconBell size={15} />}
                </button>
              </div>
              <div className="chat__messages">
                {view.map((m) => (
                  <div key={m.id} className={`msg${m.authorId === me.id ? ' mine' : ''}`}>
                    {conv.type === 'group' && m.authorId !== me.id && <Avatar user={m.author} size={32} />}
                    <div>
                      <div className="msg__bubble">
                        {conv.type === 'group' && m.authorId !== me.id && (
                          <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>{m.author?.fullName}{m.author?.verified && <Verified size={12} />}</div>
                        )}
                        {m.replyTo && (
                          <div className="msg__reply">
                            ↪ {m.replyTo.author?.fullName}: {m.replyTo.text?.slice(0, 60) || 'вложение'}
                          </div>
                        )}
                        {m.forwarded && (
                          <div className="msg__forwarded">
                            Переслано от {m.forwarded.author?.fullName}:<br />
                            {m.forwarded.text?.slice(0, 120) || 'вложение'}
                          </div>
                        )}
                        <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
                        {m.attachments?.length > 0 && (
                          <div className="msg__attachments">
                            {m.attachments.map((a, i) =>
                              a.type === 'voice' ? (
                                <div key={i} className="msg__voice" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconMic size={14} /> <audio src={a.url} controls /></div>
                              ) : a.type === 'video' ? (
                                <video key={i} src={a.url} controls />
                              ) : a.type === 'doc' ? (
                                <a key={i} href={a.url} target="_blank" rel="noreferrer" className="doc-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><IconDoc size={14} /> {a.title || 'Документ'}</a>
                              ) : (
                                <img key={i} src={a.url} alt="" />
                              )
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
                        {m.encrypted && <IconLock size={11} className="msg__lock" />}
                        <button className="post__action" style={{ padding: '0 4px', fontSize: 11 }} onClick={() => react(m.id, '❤️')} title="Реакция"><IconHeart size={13} /></button>
                        <button className="post__action" style={{ padding: '0 4px', fontSize: 11 }} onClick={() => setReplyTo(m)} title="Ответить"><IconReply size={13} /></button>
                        <button className="post__action" style={{ padding: '0 4px', fontSize: 11 }} onClick={() => setForwarding(m)} title="Переслать"><IconForward size={13} /></button>
                        {m.authorId === me.id && (
                          <>
                            <button className="post__action" style={{ padding: '0 4px', fontSize: 11 }} onClick={() => { setEditing(m.id); setText(m._plain ?? ''); }} title="Изменить"><IconEdit size={13} /></button>
                            <button className="post__action" style={{ padding: '0 4px', fontSize: 11 }} onClick={() => deleteMsg(m.id)} title="Удалить"><IconTrash size={13} /></button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
              {typing && <div className="typing">печатает…</div>}
              {replyTo && (
                <div className="chat__notice">
                  Ответ: «{replyTo.text?.slice(0, 50) || 'вложение'}»
                  <button className="post__action" onClick={() => setReplyTo(null)}>×</button>
                </div>
              )}
              {forwarding && (
                <div className="chat__notice">
                  Пересылка выбранного сообщения — нажмите «Отправить»
                  <button className="post__action" onClick={() => setForwarding(null)}>×</button>
                </div>
              )}
              <form className="chat__input" onSubmit={send} style={{ position: 'relative' }}>
                <button type="button" className="header__iconbtn" onClick={() => setEmojiOpen((v) => !v)} title="Эмодзи"><IconSmile size={20} /></button>
                {emojiOpen && (
                  <div className="emoji-picker">
                    {EMOJIS.map((em) => (
                      <button key={em} type="button" onClick={() => { setText((t) => t + em); setEmojiOpen(false); }}>{em}</button>
                    ))}
                  </div>
                )}
                <label className="header__iconbtn" style={{ cursor: 'pointer' }} title="Прикрепить файл или фото">
                  <IconAttach size={20} />
                  <input ref={fileInputRef} type="file" multiple hidden accept="image/*,video/*,.pdf,.doc,.docx,.zip,.txt" onChange={(e) => setFiles([...e.target.files])} />
                </label>
                {recording ? (
                  <button type="button" className="btn btn--danger btn--sm" onClick={stopRecording}>
                    <span className="rec-dot">●</span> Отправить голосовое
                  </button>
                ) : (
                  <button type="button" className="header__iconbtn" onClick={startRecording} title="Голосовое сообщение"><IconMic size={20} /></button>
                )}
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
                <button className="btn" disabled={!text.trim() && files.length === 0 && !forwarding}><IconSend size={16} /></button>
              </form>
              {files.length > 0 && (
                <div className="chat__notice">
                  Прикреплено: {files.map((f) => f.name).join(', ')}
                  <button className="post__action" onClick={() => setFiles([])}>×</button>
                </div>
              )}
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

      {forwarding && (
        <div className="story-viewer" style={{ background: 'rgba(0,0,0,.4)' }} onClick={() => setForwarding(null)}>
          <div className="card" style={{ width: 420, maxHeight: '80vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="card__header">Переслать сообщение кому?</div>
            {users.filter((u) => u.id !== me.id).map((u) => (
              <div key={u.id} className="dialog" onClick={() => startChat(u.id)}>
                <Avatar user={u} size={44} online={u.isOnline} />
                <div style={{ fontWeight: 600 }}>{u.fullName}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
