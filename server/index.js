const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const bcrypt = require('bcryptjs');
const multer = require('multer');

const { load, save, nextId, get } = require('./db');
const { sign, authRequired, authOptional } = require('./auth');

load();

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });
const fileUrl = (req, f) => (f ? `${req.protocol}://${req.get('host')}/uploads/${f.filename}` : null);

// ---------- helpers ----------
const publicUser = (u) =>
  u && {
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    fullName: `${u.firstName} ${u.lastName}`,
    avatar: u.avatar,
    status: u.status,
    isOnline: (Date.now() - (u.lastSeen || 0)) < 65 * 1000,
    lastSeen: u.lastSeen,
    city: u.city,
    birthday: u.birthday,
    bio: u.bio,
  };

const userById = (id) => get().users.find((u) => u.id === Number(id));

function notify(userId, type, text, link) {
  get().notifications.push({ id: nextId(), userId, type, text, link, read: false, createdAt: Date.now() });
  save();
  io.to(`user:${userId}`).emit('notification', { type, text, link });
}

function areFriends(a, b) {
  return get().friendships.some(
    (f) => (f.userId === a && f.friendId === b) || (f.userId === b && f.friendId === a)
  );
}

// ---------- AUTH ----------
app.post('/api/auth/register', async (req, res) => {
  const { firstName, lastName, email, password } = req.body;
  if (!firstName || !lastName || !email || !password)
    return res.status(400).json({ error: 'Заполните все поля' });
  if (get().users.some((u) => u.email === email.toLowerCase()))
    return res.status(400).json({ error: 'Такой email уже зарегистрирован' });
  const user = {
    id: nextId(),
    firstName,
    lastName,
    email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10),
    avatar: null,
    status: '',
    city: '',
    birthday: '',
    bio: '',
    lastSeen: Date.now(),
  };
  get().users.push(user);
  save();
  res.json({ token: sign(user), user: publicUser(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = get().users.find((u) => u.email === String(email).toLowerCase());
  if (!user || !(await bcrypt.compare(password || '', user.password)))
    return res.status(400).json({ error: 'Неверный email или пароль' });
  user.lastSeen = Date.now();
  save();
  res.json({ token: sign(user), user: publicUser(user) });
});

// ---------- USERS ----------
app.get('/api/users/me', authRequired, (req, res) => res.json(publicUser(req.user)));

app.put('/api/users/me', authRequired, upload.single('avatar'), (req, res) => {
  const { firstName, lastName, status, city, birthday, bio } = req.body;
  Object.assign(req.user, {
    firstName: firstName ?? req.user.firstName,
    lastName: lastName ?? req.user.lastName,
    status: status ?? req.user.status,
    city: city ?? req.user.city,
    birthday: birthday ?? req.user.birthday,
    bio: bio ?? req.user.bio,
  });
  if (req.file) req.user.avatar = fileUrl(req, req.file);
  save();
  res.json(publicUser(req.user));
});

app.get('/api/users/:id', authOptional, (req, res) => {
  const user = userById(req.params.id);
  if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
  const me = req.user?.id;
  const db = get();
  res.json({
    ...publicUser(user),
    friendsCount: db.friendships.filter((f) => f.userId === user.id || f.friendId === user.id).length,
    isFriend: me ? areFriends(me, user.id) : false,
    requestSent: me ? db.friendships.some((f) => f.userId === me && f.friendId === user.id && !f.accepted) : false,
    requestReceived: me ? db.friendships.some((f) => f.userId === user.id && f.friendId === me && !f.accepted) : false,
  });
});

app.get('/api/users', authRequired, (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const db = get();
  let list = db.users;
  if (q)
    list = list.filter((u) =>
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) || (u.city || '').toLowerCase().includes(q)
    );
  res.json(list.map(publicUser).slice(0, 50));
});

app.get('/api/users/:id/friends', authOptional, (req, res) => {
  const db = get();
  const ids = db.friendships
    .filter((f) => (f.userId === Number(req.params.id) || f.friendId === Number(req.params.id)) && f.accepted)
    .map((f) => (f.userId === Number(req.params.id) ? f.friendId : f.userId));
  res.json(ids.map((id) => publicUser(userById(id))).filter(Boolean));
});

// ---------- FRIENDS ----------
app.post('/api/friends/request/:id', authRequired, (req, res) => {
  const target = Number(req.params.id);
  if (target === req.user.id) return res.status(400).json({ error: 'Нельзя добавить себя' });
  const db = get();
  const existing = db.friendships.find(
    (f) => (f.userId === target && f.friendId === req.user.id) || (f.userId === req.user.id && f.friendId === target)
  );
  if (existing) return res.status(400).json({ error: 'Заявка уже существует' });
  db.friendships.push({ id: nextId(), userId: req.user.id, friendId: target, accepted: false, createdAt: Date.now() });
  save();
  notify(target, 'friend_request', `${req.user.firstName} ${req.user.lastName} хочет добавить вас в друзья`, `/profile/${req.user.id}`);
  res.json({ ok: true });
});

app.post('/api/friends/accept/:id', authRequired, (req, res) => {
  const from = Number(req.params.id);
  const f = get().friendships.find((x) => x.userId === from && x.friendId === req.user.id && !x.accepted);
  if (!f) return res.status(404).json({ error: 'Заявка не найдена' });
  f.accepted = true;
  save();
  notify(from, 'friend_accept', `${req.user.firstName} ${req.user.lastName} принял(а) вашу заявку в друзья`, `/profile/${req.user.id}`);
  res.json({ ok: true });
});

app.post('/api/friends/remove/:id', authRequired, (req, res) => {
  const other = Number(req.params.id);
  const db = get();
  db.friendships = db.friendships.filter(
    (f) => !((f.userId === req.user.id && f.friendId === other) || (f.userId === other && f.friendId === req.user.id))
  );
  save();
  res.json({ ok: true });
});

app.get('/api/friends/requests', authRequired, (req, res) => {
  const db = get();
  const incoming = db.friendships
    .filter((f) => f.friendId === req.user.id && !f.accepted)
    .map((f) => publicUser(userById(f.userId)));
  const outgoing = db.friendships
    .filter((f) => f.userId === req.user.id && !f.accepted)
    .map((f) => publicUser(userById(f.friendId)));
  res.json({ incoming, outgoing });
});

app.get('/api/friends/suggestions', authRequired, (req, res) => {
  const db = get();
  const friendIds = new Set(
    db.friendships
      .filter((f) => f.userId === req.user.id || f.friendId === req.user.id)
      .map((f) => (f.userId === req.user.id ? f.friendId : f.userId))
  );
  friendIds.add(req.user.id);
  const suggestions = db.users.filter((u) => !friendIds.has(u.id)).slice(0, 6).map(publicUser);
  res.json(suggestions);
});

// ---------- POSTS / FEED ----------
app.get('/api/feed', authRequired, (req, res) => {
  const db = get();
  const friendIds = db.friendships
    .filter((f) => f.userId === req.user.id || f.friendId === req.user.id)
    .map((f) => (f.userId === req.user.id ? f.friendId : f.userId));
  const myCommunityIds = db.communityMembers.filter((m) => m.userId === req.user.id).map((m) => m.communityId);
  const posts = db.posts
    .filter(
      (p) =>
        (p.ownerType === 'user' && (friendIds.includes(p.ownerId) || p.ownerId === req.user.id)) ||
        (p.ownerType === 'community' && myCommunityIds.includes(p.ownerId))
    )
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json(posts.map(hydratePost));
});

app.get('/api/wall/:type/:id', authOptional, (req, res) => {
  const ownerId = Number(req.params.id);
  const posts = get()
    .posts.filter((p) => p.ownerType === req.params.type && p.ownerId === ownerId)
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json(posts.map(hydratePost));
});

function hydratePost(p) {
  const db = get();
  const author = p.authorType === 'community' ? db.communities.find((c) => c.id === p.authorId) : userById(p.authorId);
  const source = p.repostOf ? db.posts.find((x) => x.id === p.repostOf) : null;
  return {
    ...p,
    repostSource: source
      ? {
          text: source.text,
          attachments: source.attachments,
          createdAt: source.createdAt,
          author:
            source.authorType === 'community'
              ? (() => { const c = db.communities.find((c) => c.id === source.authorId); return c && { id: c.id, fullName: c.name, avatar: c.avatar, isCommunity: true }; })()
              : publicUser(userById(source.authorId)),
        }
      : null,
    author: author
      ? p.authorType === 'community'
        ? { id: author.id, fullName: author.name, avatar: author.avatar, isCommunity: true, screenName: author.screenName }
        : publicUser(author)
      : null,
    owner:
      p.ownerType === 'community'
        ? db.communities.find((c) => c.id === p.ownerId) && {
            id: p.ownerId,
            fullName: db.communities.find((c) => c.id === p.ownerId).name,
            avatar: db.communities.find((c) => c.id === p.ownerId).avatar,
            isCommunity: true,
          }
        : publicUser(userById(p.ownerId)),
    comments: db.comments.filter((c) => c.postId === p.id).length,
    reposts: db.posts.filter((x) => x.repostOf === p.id).length,
  };
}

app.post('/api/posts', authRequired, upload.array('attachments', 10), (req, res) => {
  const { text, ownerType, ownerId } = req.body;
  const db = get();
  let post = {
    id: nextId(),
    authorId: req.user.id,
    authorType: 'user',
    ownerType: ownerType || 'user',
    ownerId: Number(ownerId || req.user.id),
    text: text || '',
    attachments: (req.files || []).map((f) => ({ type: f.mimetype.startsWith('video') ? 'video' : 'photo', url: fileUrl(req, f) })),
    repostOf: req.body.repostOf ? Number(req.body.repostOf) : null,
    likes: [],
    createdAt: Date.now(),
  };
  db.posts.push(post);
  save();
  if (post.ownerId !== req.user.id)
    notify(post.ownerId, 'wall_post', `${req.user.firstName} ${req.user.lastName} оставил(а) запись на вашей стене`, `/profile/${post.ownerId}`);
  res.json(hydratePost(post));
});

app.post('/api/posts/:id/like', authRequired, (req, res) => {
  const p = get().posts.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Запись не найдена' });
  const i = p.likes.indexOf(req.user.id);
  if (i === -1) {
    p.likes.push(req.user.id);
    if (p.authorId !== req.user.id)
      notify(p.authorId, 'like', `${req.user.firstName} ${req.user.lastName} оценил(а) вашу запись`, '/');
  } else p.likes.splice(i, 1);
  save();
  res.json({ likes: p.likes.length, liked: i === -1 });
});

app.delete('/api/posts/:id', authRequired, (req, res) => {
  const db = get();
  const p = db.posts.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Запись не найдена' });
  const owner = p.ownerType === 'user' ? p.ownerId : null;
  const isOwner = p.authorId === req.user.id || owner === req.user.id;
  const isAdmin = p.ownerType === 'community' && db.communityMembers.some((m) => m.communityId === p.ownerId && m.userId === req.user.id && m.role === 'admin');
  if (!isOwner && !isAdmin) return res.status(403).json({ error: 'Нет прав' });
  db.posts = db.posts.filter((x) => x.id !== p.id);
  db.comments = db.comments.filter((c) => c.postId !== p.id);
  save();
  res.json({ ok: true });
});

app.get('/api/posts/:id/comments', authRequired, (req, res) => {
  const db = get();
  res.json(
    db.comments
      .filter((c) => c.postId === Number(req.params.id))
      .map((c) => ({ ...c, author: publicUser(userById(c.authorId)) }))
  );
});

app.post('/api/posts/:id/comments', authRequired, (req, res) => {
  const db = get();
  const p = db.posts.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Запись не найдена' });
  const c = { id: nextId(), postId: p.id, authorId: req.user.id, text: req.body.text, createdAt: Date.now() };
  db.comments.push(c);
  save();
  if (p.authorId !== req.user.id)
    notify(p.authorId, 'comment', `${req.user.firstName} ${req.user.lastName} прокомментировал(а) вашу запись`, '/');
  res.json({ ...c, author: publicUser(req.user) });
});

// ---------- COMMUNITIES ----------
app.get('/api/communities', authOptional, (req, res) => {
  const db = get();
  const q = String(req.query.q || '').toLowerCase();
  let list = db.communities;
  if (q) list = list.filter((c) => c.name.toLowerCase().includes(q));
  res.json(
    list.map((c) => ({
      ...c,
      membersCount: db.communityMembers.filter((m) => m.communityId === c.id).length,
      isMember: req.user ? db.communityMembers.some((m) => m.communityId === c.id && m.userId === req.user.id) : false,
    }))
  );
});

app.get('/api/communities/mine', authRequired, (req, res) => {
  const db = get();
  const ids = db.communityMembers.filter((m) => m.userId === req.user.id).map((m) => m.communityId);
  res.json(db.communities.filter((c) => ids.includes(c.id)).map((c) => ({ ...c, membersCount: db.communityMembers.filter((m) => m.communityId === c.id).length, isMember: true })));
});

app.get('/api/communities/:id', authOptional, (req, res) => {
  const db = get();
  const c = db.communities.find((x) => x.id === Number(req.params.id));
  if (!c) return res.status(404).json({ error: 'Сообщество не найдено' });
  const members = db.communityMembers.filter((m) => m.communityId === c.id);
  res.json({
    ...c,
    membersCount: members.length,
    isMember: req.user ? members.some((m) => m.userId === req.user.id) : false,
    myRole: req.user ? (members.find((m) => m.userId === req.user.id) || {}).role : null,
  });
});

app.post('/api/communities', authRequired, upload.single('avatar'), (req, res) => {
  const { name, type, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Укажите название' });
  const c = {
    id: nextId(),
    name,
    type: type || 'group',
    description: description || '',
    avatar: req.file ? fileUrl(req, req.file) : null,
    screenName: `club${nextId()}`,
    createdBy: req.user.id,
    createdAt: Date.now(),
  };
  get().communities.push(c);
  get().communityMembers.push({ id: nextId(), communityId: c.id, userId: req.user.id, role: 'admin', joinedAt: Date.now() });
  save();
  res.json(c);
});

app.post('/api/communities/:id/join', authRequired, (req, res) => {
  const db = get();
  const id = Number(req.params.id);
  if (!db.communityMembers.some((m) => m.communityId === id && m.userId === req.user.id)) {
    db.communityMembers.push({ id: nextId(), communityId: id, userId: req.user.id, role: 'member', joinedAt: Date.now() });
    save();
  }
  res.json({ ok: true });
});

app.post('/api/communities/:id/leave', authRequired, (req, res) => {
  const db = get();
  db.communityMembers = db.communityMembers.filter((m) => !(m.communityId === Number(req.params.id) && m.userId === req.user.id));
  save();
  res.json({ ok: true });
});

// ---------- MESSAGES ----------
function conversationPayload(conv, meId) {
  const db = get();
  const members = db.conversationMembers
    .filter((m) => m.conversationId === conv.id)
    .map((m) => ({ ...publicUser(userById(m.userId)), role: m.role }));
  const last = db.messages.filter((m) => m.conversationId === conv.id).sort((a, b) => b.createdAt - a.createdAt)[0];
  const me = members.find((m) => m.id === meId);
  const lastRead = me ? me.lastReadMessageId || 0 : 0;
  const unread = db.messages.filter((m) => m.conversationId === conv.id && m.authorId !== meId && m.id > lastRead).length;
  const title =
    conv.type === 'group'
      ? conv.title
      : (() => {
          const other = members.find((m) => m.id !== meId);
          return other ? other.fullName : 'Диалог';
        })();
  const avatar =
    conv.type === 'group' ? conv.avatar : (members.find((m) => m.id !== meId) || {}).avatar || null;
  return { ...conv, members, lastMessage: last, unread, title, avatar };
}

app.get('/api/conversations', authRequired, (req, res) => {
  const db = get();
  const convIds = db.conversationMembers.filter((m) => m.userId === req.user.id).map((m) => m.conversationId);
  const list = db.conversations
    .filter((c) => convIds.includes(c.id))
    .map((c) => conversationPayload(c, req.user.id))
    .sort((a, b) => (b.lastMessage?.createdAt || 0) - (a.lastMessage?.createdAt || 0));
  res.json(list);
});

app.post('/api/conversations', authRequired, (req, res) => {
  const db = get();
  const { userIds, title } = req.body;
  const ids = [...new Set([req.user.id, ...(userIds || []).map(Number)])];
  if (ids.length === 2) {
    const existing = db.conversations.find((c) => {
      if (c.type !== 'private') return false;
      const members = db.conversationMembers.filter((m) => m.conversationId === c.id).map((m) => m.userId);
      return members.includes(ids[0]) && members.includes(ids[1]) && members.length === 2;
    });
    if (existing) return res.json(conversationPayload(existing, req.user.id));
  }
  const conv = { id: nextId(), type: ids.length > 2 ? 'group' : 'private', title: title || null, avatar: null, createdAt: Date.now() };
  db.conversations.push(conv);
  ids.forEach((uid) => db.conversationMembers.push({ id: nextId(), conversationId: conv.id, userId: uid, role: uid === req.user.id ? 'owner' : 'member', lastReadMessageId: 0 }));
  save();
  res.json(conversationPayload(conv, req.user.id));
});

app.get('/api/conversations/:id/messages', authRequired, (req, res) => {
  const db = get();
  const me = db.conversationMembers.find((m) => m.conversationId === Number(req.params.id) && m.userId === req.user.id);
  if (!me) return res.status(403).json({ error: 'Нет доступа' });
  const msgs = db.messages
    .filter((m) => m.conversationId === Number(req.params.id))
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((m) => ({ ...m, author: publicUser(userById(m.authorId)) }));
  const maxId = msgs.length ? msgs[msgs.length - 1].id : 0;
  me.lastReadMessageId = Math.max(me.lastReadMessageId || 0, maxId);
  save();
  res.json(msgs);
});

app.post('/api/conversations/:id/messages', authRequired, (req, res) => {
  const db = get();
  const convId = Number(req.params.id);
  const me = db.conversationMembers.find((m) => m.conversationId === convId && m.userId === req.user.id);
  if (!me) return res.status(403).json({ error: 'Нет доступа' });
  const msg = {
    id: nextId(),
    conversationId: convId,
    authorId: req.user.id,
    text: req.body.text || '',
    attachments: req.body.attachments || [],
    createdAt: Date.now(),
    edited: false,
  };
  db.messages.push(msg);
  save();
  const payload = { ...msg, author: publicUser(req.user) };
  io.to(`conv:${convId}`).emit('message:new', payload);
  db.conversationMembers
    .filter((m) => m.conversationId === convId && m.userId !== req.user.id)
    .forEach((m) => io.to(`user:${m.userId}`).emit('conversation:update', conversationPayload(db.conversations.find((c) => c.id === convId), m.userId)));
  res.json(payload);
});

app.put('/api/messages/:id', authRequired, (req, res) => {
  const db = get();
  const m = db.messages.find((x) => x.id === Number(req.params.id));
  if (!m || m.authorId !== req.user.id) return res.status(403).json({ error: 'Нет прав' });
  m.text = req.body.text;
  m.edited = true;
  save();
  io.to(`conv:${m.conversationId}`).emit('message:edit', { ...m, author: publicUser(req.user) });
  res.json({ ok: true });
});

app.delete('/api/messages/:id', authRequired, (req, res) => {
  const db = get();
  const m = db.messages.find((x) => x.id === Number(req.params.id));
  if (!m || m.authorId !== req.user.id) return res.status(403).json({ error: 'Нет прав' });
  db.messages = db.messages.filter((x) => x.id !== m.id);
  save();
  io.to(`conv:${m.conversationId}`).emit('message:delete', { id: m.id, conversationId: m.conversationId });
  res.json({ ok: true });
});

app.post('/api/messages/:id/react', authRequired, (req, res) => {
  const db = get();
  const m = db.messages.find((x) => x.id === Number(req.params.id));
  if (!m) return res.status(404).json({ error: 'Сообщение не найдено' });
  const emoji = req.body.emoji || '❤️';
  m.reactions = m.reactions || {};
  const arr = m.reactions[emoji] || [];
  const i = arr.indexOf(req.user.id);
  if (i === -1) arr.push(req.user.id);
  else arr.splice(i, 1);
  if (arr.length === 0) delete m.reactions[emoji];
  else m.reactions[emoji] = arr;
  save();
  io.to(`conv:${m.conversationId}`).emit('message:react', { id: m.id, reactions: m.reactions });
  res.json({ reactions: m.reactions });
});

// ---------- MEDIA: albums/photos, audio, video, stories ----------
app.get('/api/photos/:type/:id', authOptional, (req, res) => {
  const db = get();
  const ownerId = Number(req.params.id);
  const albums = db.albums.filter((a) => a.ownerType === req.params.type && a.ownerId === ownerId);
  const photos = db.photos
    .filter((p) => p.ownerType === req.params.type && p.ownerId === ownerId)
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json({ albums, photos });
});

app.post('/api/photos/:type/:id', authRequired, upload.array('photos', 20), (req, res) => {
  const db = get();
  const ownerType = req.params.type;
  const ownerId = Number(req.params.id);
  if (ownerType === 'user' && ownerId !== req.user.id) return res.status(403).json({ error: 'Нет прав' });
  const created = (req.files || []).map((f) => {
    const p = { id: nextId(), ownerType, ownerId, url: fileUrl(req, f), createdAt: Date.now() };
    db.photos.push(p);
    return p;
  });
  save();
  res.json(created);
});

app.get('/api/audios', authOptional, (req, res) => {
  const db = get();
  res.json([...db.audios].sort((a, b) => b.createdAt - a.createdAt).map((a) => ({ ...a, author: publicUser(userById(a.authorId)) })));
});

app.post('/api/audios', authRequired, upload.single('audio'), (req, res) => {
  const { title, artist } = req.body;
  const db = get();
  const a = { id: nextId(), title: title || 'Без названия', artist: artist || 'Неизвестный исполнитель', url: fileUrl(req, req.file), authorId: req.user.id, createdAt: Date.now() };
  db.audios.push(a);
  save();
  res.json({ ...a, author: publicUser(req.user) });
});

app.get('/api/videos', authOptional, (req, res) => {
  const db = get();
  res.json([...db.videos].sort((a, b) => b.createdAt - a.createdAt).map((v) => ({ ...v, author: publicUser(userById(v.authorId)) })));
});

app.post('/api/videos', authRequired, upload.single('video'), (req, res) => {
  const { title, kind } = req.body;
  const db = get();
  const v = { id: nextId(), title: title || 'Без названия', kind: kind || 'video', url: fileUrl(req, req.file), authorId: req.user.id, createdAt: Date.now() };
  db.videos.push(v);
  save();
  res.json({ ...v, author: publicUser(req.user) });
});

app.get('/api/stories', authRequired, (req, res) => {
  const db = get();
  const now = Date.now();
  const friendIds = db.friendships.filter((f) => f.userId === req.user.id || f.friendId === req.user.id).map((f) => (f.userId === req.user.id ? f.friendId : f.userId));
  const visible = db.stories.filter((s) => now - s.createdAt < 24 * 3600 * 1000 && (s.authorId === req.user.id || friendIds.includes(s.authorId)));
  const byUser = {};
  visible.forEach((s) => {
    (byUser[s.authorId] = byUser[s.authorId] || []).push(s);
  });
  res.json(Object.entries(byUser).map(([uid, items]) => ({ user: publicUser(userById(Number(uid))), items })));
});

app.post('/api/stories', authRequired, upload.single('media'), (req, res) => {
  const db = get();
  const s = { id: nextId(), authorId: req.user.id, type: req.file.mimetype.startsWith('video') ? 'video' : 'photo', url: fileUrl(req, req.file), createdAt: Date.now() };
  db.stories.push(s);
  save();
  res.json(s);
});

// ---------- NOTIFICATIONS / SEARCH ----------
app.get('/api/notifications', authRequired, (req, res) => {
  const db = get();
  res.json(db.notifications.filter((n) => n.userId === req.user.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, 50));
});

app.post('/api/notifications/read', authRequired, (req, res) => {
  get().notifications.forEach((n) => {
    if (n.userId === req.user.id) n.read = true;
  });
  save();
  res.json({ ok: true });
});

app.get('/api/search', authOptional, (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const db = get();
  if (!q) return res.json({ users: [], communities: [], posts: [] });
  res.json({
    users: db.users.filter((u) => `${u.firstName} ${u.lastName}`.toLowerCase().includes(q)).slice(0, 10).map(publicUser),
    communities: db.communities.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 10),
    posts: db.posts.filter((p) => p.text.toLowerCase().includes(q)).slice(0, 10).map(hydratePost),
  });
});

// ---------- SOCKET.IO ----------
const online = new Map();

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  try {
    const payload = require('jsonwebtoken').verify(token, require('./auth').SECRET);
    socket.userId = payload.id;
    next();
  } catch (e) {
    next(new Error('unauthorized'));
  }
});

io.on('connection', (socket) => {
  const uid = socket.userId;
  socket.join(`user:${uid}`);
  socket.join(`conv:${uid}`);
  online.set(uid, (online.get(uid) || 0) + 1);
  io.emit('presence', { userId: uid, online: true });

  socket.on('join:conversation', (convId) => socket.join(`conv:${convId}`));
  socket.on('leave:conversation', (convId) => socket.leave(`conv:${convId}`));
  socket.on('typing', ({ conversationId }) => {
    socket.to(`conv:${conversationId}`).emit('typing', { userId: uid, conversationId });
  });

  socket.on('disconnect', () => {
    const n = (online.get(uid) || 1) - 1;
    if (n <= 0) {
      online.delete(uid);
      const user = userById(uid);
      if (user) {
        user.lastSeen = Date.now();
        save();
      }
      io.emit('presence', { userId: uid, online: false, lastSeen: Date.now() });
    } else online.set(uid, n);
  });
});

// ---------- static client ----------
const dist = path.join(__dirname, '..', 'client', 'dist');
if (require('fs').existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Связь server: http://localhost:${PORT}`));
