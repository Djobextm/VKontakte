const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const bcrypt = require('bcryptjs');
const multer = require('multer');

const { load, save, nextId, get } = require('./db');
const { sign, authRequired, authOptional, SECRET } = require('./auth');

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
    isOnline: Date.now() - (u.lastSeen || 0) < 65 * 1000,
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

function isBlocked(a, b) {
  const ua = userById(a);
  const ub = userById(b);
  return (ua?.blocked || []).includes(b) || (ub?.blocked || []).includes(a);
}

function isAdminOf(communityId, userId) {
  return get().communityMembers.some(
    (m) => m.communityId === communityId && m.userId === userId && m.role === 'admin'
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
    firstName, lastName,
    email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10),
    avatar: null, status: '', city: '', birthday: '', bio: '',
    interests: '', favMusic: '', favFilms: '', favBooks: '', activities: '', education: '', career: '', website: '',
    privacy: 'all', blocked: [],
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
  const fields = ['firstName', 'lastName', 'status', 'city', 'birthday', 'bio', 'interests', 'favMusic', 'favFilms', 'favBooks', 'activities', 'education', 'career', 'website', 'privacy'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) req.user[f] = req.body[f];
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
  const friend = me ? areFriends(me, user.id) : false;
  const restricted = user.privacy === 'friends' && user.id !== me && !friend;
  const base = {
    ...publicUser(user),
    friendsCount: db.friendships.filter((f) => (f.userId === user.id || f.friendId === user.id) && f.accepted).length,
    followersCount: db.follows.filter((f) => f.userId === user.id).length,
    isFriend: friend,
    iFollow: me ? db.follows.some((f) => f.followerId === me && f.userId === user.id) : false,
    followsMe: me ? db.follows.some((f) => f.followerId === user.id && f.userId === me) : false,
    requestSent: me ? db.friendships.some((f) => f.userId === me && f.friendId === user.id && !f.accepted) : false,
    requestReceived: me ? db.friendships.some((f) => f.userId === user.id && f.friendId === me && !f.accepted) : false,
    interests: user.interests || '',
    favMusic: user.favMusic || '',
    favFilms: user.favFilms || '',
    favBooks: user.favBooks || '',
    activities: user.activities || '',
    education: user.education || '',
    career: user.career || '',
    website: user.website || '',
    restricted,
    blockedByMe: me ? (userById(me).blocked || []).includes(user.id) : false,
  };
  if (restricted) {
    return res.json({ ...base, bio: '', city: '', birthday: '', interests: '', favMusic: '', favFilms: '', favBooks: '', activities: '', education: '', career: '', website: '' });
  }
  res.json(base);
});

app.get('/api/users', authRequired, (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const db = get();
  let list = db.users.filter((u) => !(u.blocked || []).includes(req.user.id) && !(req.user.blocked || []).includes(u.id));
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

// ---------- FOLLOWERS ----------
app.post('/api/users/:id/follow', authRequired, (req, res) => {
  const db = get();
  const target = Number(req.params.id);
  if (target === req.user.id) return res.status(400).json({ error: 'Нельзя подписаться на себя' });
  if (isBlocked(req.user.id, target)) return res.status(403).json({ error: 'Действие недоступно' });
  if (!db.follows.some((f) => f.followerId === req.user.id && f.userId === target)) {
    db.follows.push({ id: nextId(), followerId: req.user.id, userId: target, createdAt: Date.now() });
    save();
    notify(target, 'follow', `${req.user.firstName} ${req.user.lastName} подписался(ась) на вас`, `/profile/${req.user.id}`);
  }
  res.json({ ok: true });
});

app.post('/api/users/:id/unfollow', authRequired, (req, res) => {
  const db = get();
  db.follows = db.follows.filter((f) => !(f.followerId === req.user.id && f.userId === Number(req.params.id)));
  save();
  res.json({ ok: true });
});

app.get('/api/users/:id/followers', authOptional, (req, res) => {
  const db = get();
  res.json(db.follows.filter((f) => f.userId === Number(req.params.id)).map((f) => publicUser(userById(f.followerId))).filter(Boolean));
});

app.get('/api/users/:id/following', authOptional, (req, res) => {
  const db = get();
  res.json(db.follows.filter((f) => f.followerId === Number(req.params.id)).map((f) => publicUser(userById(f.userId))).filter(Boolean));
});

// ---------- BLACKLIST ----------
app.post('/api/users/:id/block', authRequired, (req, res) => {
  const id = Number(req.params.id);
  req.user.blocked = req.user.blocked || [];
  if (!req.user.blocked.includes(id)) req.user.blocked.push(id);
  get().friendships = get().friendships.filter(
    (f) => !((f.userId === req.user.id && f.friendId === id) || (f.userId === id && f.friendId === req.user.id))
  );
  save();
  res.json({ ok: true });
});

app.post('/api/users/:id/unblock', authRequired, (req, res) => {
  req.user.blocked = (req.user.blocked || []).filter((id) => id !== Number(req.params.id));
  save();
  res.json({ ok: true });
});

app.get('/api/me/blacklist', authRequired, (req, res) => {
  res.json((req.user.blocked || []).map((id) => publicUser(userById(id))).filter(Boolean));
});

// ---------- FRIENDS ----------
app.post('/api/friends/request/:id', authRequired, (req, res) => {
  const target = Number(req.params.id);
  if (target === req.user.id) return res.status(400).json({ error: 'Нельзя добавить себя' });
  if (isBlocked(req.user.id, target)) return res.status(403).json({ error: 'Действие недоступно' });
  const db = get();
  if (!db.follows.some((f) => f.followerId === req.user.id && f.userId === target)) {
    db.follows.push({ id: nextId(), followerId: req.user.id, userId: target, createdAt: Date.now() });
  }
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
  const suggestions = db.users
    .filter((u) => !friendIds.has(u.id) && !(u.blocked || []).includes(req.user.id) && !(req.user.blocked || []).includes(u.id))
    .slice(0, 6)
    .map(publicUser);
  res.json(suggestions);
});

app.get('/api/friends/birthdays', authRequired, (req, res) => {
  const db = get();
  const friendIds = db.friendships
    .filter((f) => (f.userId === req.user.id || f.friendId === req.user.id) && f.accepted)
    .map((f) => (f.userId === req.user.id ? f.friendId : f.userId));
  const today = new Date();
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const list = friendIds
    .map((id) => userById(id))
    .filter((u) => u && u.birthday)
    .map((u) => {
      const parts = u.birthday.split('.').map(Number);
      const m = (parts[1] || 1) - 1;
      const d = parts[2] || parts[0] || 1;
      const next = new Date(today.getFullYear(), m, d);
      if (next < todayMid) next.setFullYear(today.getFullYear() + 1);
      return { ...publicUser(u), birthday: u.birthday, inDays: Math.round((next - todayMid) / 86400000) };
    })
    .filter((u) => u.inDays <= 30)
    .sort((a, b) => a.inDays - b.inDays);
  res.json(list);
});

// ---------- POSTS / FEED ----------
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

app.get('/api/feed', authRequired, (req, res) => {
  const db = get();
  const mode = req.query.mode || 'news';
  const friendIds = db.friendships
    .filter((f) => f.userId === req.user.id || f.friendId === req.user.id)
    .map((f) => (f.userId === req.user.id ? f.friendId : f.userId));
  const myCommunityIds = db.communityMembers.filter((m) => m.userId === req.user.id).map((m) => m.communityId);
  let posts = db.posts.filter(
    (p) =>
      (p.ownerType === 'user' && (friendIds.includes(p.ownerId) || p.ownerId === req.user.id)) ||
      (p.ownerType === 'community' && myCommunityIds.includes(p.ownerId))
  );
  if (mode === 'interesting') {
    posts = [...posts].sort((a, b) => (b.likes.length * 2 + (b.views || 0)) - (a.likes.length * 2 + (a.views || 0)));
  } else {
    posts = [...posts].sort((a, b) => b.createdAt - a.createdAt);
  }
  res.json(posts.map(hydratePost));
});

app.get('/api/wall/:type/:id', authOptional, (req, res) => {
  const db = get();
  const ownerId = Number(req.params.id);
  if (req.params.type === 'user') {
    const u = userById(ownerId);
    if (u && u.privacy === 'friends' && (!req.user || (req.user.id !== ownerId && !areFriends(req.user.id, ownerId))))
      return res.status(403).json({ error: 'Стена скрыта настройками приватности' });
  }
  const posts = db.posts.filter((p) => p.ownerType === req.params.type && p.ownerId === ownerId);
  const pinned = posts.filter((p) => p.pinned).sort((a, b) => b.createdAt - a.createdAt);
  const rest = posts.filter((p) => !p.pinned).sort((a, b) => b.createdAt - a.createdAt);
  res.json([...pinned, ...rest].map(hydratePost));
});

app.post('/api/posts', authRequired, upload.array('attachments', 10), (req, res) => {
  const { text, ownerType, ownerId, poll } = req.body;
  const db = get();
  const post = {
    id: nextId(),
    authorId: req.user.id,
    authorType: 'user',
    ownerType: ownerType || 'user',
    ownerId: Number(ownerId || req.user.id),
    text: text || '',
    attachments: (req.files || []).map((f) => ({ type: f.mimetype.startsWith('video') ? 'video' : 'photo', url: fileUrl(req, f) })),
    poll: poll ? JSON.parse(poll) : null,
    repostOf: req.body.repostOf ? Number(req.body.repostOf) : null,
    likes: [],
    pinned: false,
    views: 0,
    createdAt: Date.now(),
  };
  db.posts.push(post);
  save();
  if (post.ownerId !== req.user.id)
    notify(post.ownerId, 'wall_post', `${req.user.firstName} ${req.user.lastName} оставил(а) запись на вашей стене`, `/profile/${post.ownerId}`);
  res.json(hydratePost(post));
});

app.post('/api/posts/:id/pin', authRequired, (req, res) => {
  const db = get();
  const p = db.posts.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Запись не найдена' });
  const isOwner = p.authorId === req.user.id || (p.ownerType === 'user' && p.ownerId === req.user.id) || (p.ownerType === 'community' && isAdminOf(p.ownerId, req.user.id));
  if (!isOwner) return res.status(403).json({ error: 'Нет прав' });
  if (!p.pinned) db.posts.forEach((x) => { if (x.ownerType === p.ownerType && x.ownerId === p.ownerId) x.pinned = false; });
  p.pinned = !p.pinned;
  save();
  res.json({ pinned: p.pinned });
});

app.post('/api/posts/:id/view', (req, res) => {
  const p = get().posts.find((x) => x.id === Number(req.params.id));
  if (p) {
    p.views = (p.views || 0) + 1;
    save();
  }
  res.json({ ok: true });
});

app.post('/api/polls/:postId/vote', authRequired, (req, res) => {
  const p = get().posts.find((x) => x.id === Number(req.params.postId));
  if (!p || !p.poll) return res.status(404).json({ error: 'Опрос не найден' });
  const idx = Number(req.body.optionIndex);
  p.poll.options.forEach((o) => {
    const pos = o.votes.indexOf(req.user.id);
    if (pos !== -1) o.votes.splice(pos, 1);
  });
  if (idx >= 0 && idx < p.poll.options.length) p.poll.options[idx].votes.push(req.user.id);
  save();
  res.json({ poll: p.poll });
});

app.post('/api/posts/:id/like', authRequired, (req, res) => {
  const db = get();
  const p = db.posts.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Запись не найдена' });
  const i = p.likes.indexOf(req.user.id);
  if (i === -1) {
    p.likes.push(req.user.id);
    db.bookmarks.push({ id: nextId(), userId: req.user.id, postId: p.id, createdAt: Date.now() });
    if (p.authorId !== req.user.id)
      notify(p.authorId, 'like', `${req.user.firstName} ${req.user.lastName} оценил(а) вашу запись`, '/');
  } else {
    p.likes.splice(i, 1);
    db.bookmarks = db.bookmarks.filter((b) => !(b.userId === req.user.id && b.postId === p.id));
  }
  save();
  res.json({ likes: p.likes.length, liked: i === -1 });
});

app.delete('/api/posts/:id', authRequired, (req, res) => {
  const db = get();
  const p = db.posts.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Запись не найдена' });
  const owner = p.ownerType === 'user' ? p.ownerId : null;
  const isOwner = p.authorId === req.user.id || owner === req.user.id;
  const isAdmin = p.ownerType === 'community' && isAdminOf(p.ownerId, req.user.id);
  if (!isOwner && !isAdmin) return res.status(403).json({ error: 'Нет прав' });
  db.posts = db.posts.filter((x) => x.id !== p.id);
  db.comments = db.comments.filter((c) => c.postId !== p.id);
  db.bookmarks = db.bookmarks.filter((b) => b.postId !== p.id);
  save();
  res.json({ ok: true });
});

// comments: likes + replies
app.get('/api/posts/:id/comments', authRequired, (req, res) => {
  const db = get();
  res.json(
    db.comments
      .filter((c) => c.postId === Number(req.params.id))
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((c) => ({
        ...c,
        author: publicUser(userById(c.authorId)),
        replyToAuthor: c.replyTo ? publicUser(userById((db.comments.find((x) => x.id === c.replyTo) || {}).authorId)) : null,
      }))
  );
});

app.post('/api/posts/:id/comments', authRequired, (req, res) => {
  const db = get();
  const p = db.posts.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Запись не найдена' });
  const c = { id: nextId(), postId: p.id, authorId: req.user.id, text: req.body.text, replyTo: req.body.replyTo ? Number(req.body.replyTo) : null, likes: [], createdAt: Date.now() };
  db.comments.push(c);
  save();
  if (p.authorId !== req.user.id)
    notify(p.authorId, 'comment', `${req.user.firstName} ${req.user.lastName} прокомментировал(а) вашу запись`, '/');
  res.json({ ...c, author: publicUser(req.user), replyToAuthor: null });
});

app.post('/api/comments/:id/like', authRequired, (req, res) => {
  const c = get().comments.find((x) => x.id === Number(req.params.id));
  if (!c) return res.status(404).json({ error: 'Комментарий не найден' });
  c.likes = c.likes || [];
  const i = c.likes.indexOf(req.user.id);
  if (i === -1) c.likes.push(req.user.id);
  else c.likes.splice(i, 1);
  save();
  res.json({ likes: c.likes.length, liked: i === -1 });
});

// ---------- BOOKMARKS ----------
app.get('/api/bookmarks', authRequired, (req, res) => {
  const db = get();
  const ids = db.bookmarks.filter((b) => b.userId === req.user.id).map((b) => b.postId);
  res.json(db.posts.filter((p) => ids.includes(p.id)).sort((a, b) => b.createdAt - a.createdAt).map(hydratePost));
});
// ---------- communities ----------
const communityPayload = (c, user) => ({
  ...c,
  membersCount: get().communityMembers.filter((m) => m.communityId === c.id).length,
  isMember: user ? get().communityMembers.some((m) => m.communityId === c.id && m.userId === user.id) : false,
});

app.get('/api/communities/mine', authRequired, (req, res) => {
  const ids = get().communityMembers.filter((m) => m.userId === req.user.id).map((m) => m.communityId);
  res.json(get().communities.filter((c) => ids.includes(c.id)).map((c) => communityPayload(c, req.user)));
});

app.get('/api/communities', authOptional, (req, res) => {
  let list = get().communities.slice();
  if (req.query.type) list = list.filter((c) => c.type === req.query.type);
  if (req.query.mine === '1' && req.user)
    list = list.filter((c) => get().communityMembers.some((m) => m.communityId === c.id && m.userId === req.user.id));
  if (req.query.q)
    list = list.filter((c) => (c.name || '').toLowerCase().includes(String(req.query.q).toLowerCase()));
  res.json(list.map((c) => communityPayload(c, req.user)));
});

app.post('/api/communities', authRequired, upload.single('avatar'), (req, res) => {
  const { name, type, description, eventDate, eventPlace } = req.body;
  if (!name) return res.status(400).json({ error: 'Укажите название' });
  const c = {
    id: nextId(),
    name,
    type: type || 'group',
    description: description || '',
    avatar: fileUrl(req, req.file),
    eventDate: eventDate || null,
    eventPlace: eventPlace || null,
    ownerId: req.user.id,
    createdAt: Date.now(),
  };
  get().communities.push(c);
  get().communityMembers.push({ communityId: c.id, userId: req.user.id, role: 'admin', eventStatus: null, joinedAt: Date.now() });
  save();
  res.json(communityPayload(c, req.user));
});

app.get('/api/communities/:id', authOptional, (req, res) => {
  const c = get().communities.find((x) => x.id === Number(req.params.id));
  if (!c) return res.status(404).json({ error: 'Сообщество не найдено' });
  const me = req.user
    ? get().communityMembers.find((m) => m.communityId === c.id && m.userId === req.user.id)
    : null;
  res.json({
    ...communityPayload(c, req.user),
    myRole: me?.role || null,
    myEventStatus: me?.eventStatus || null,
  });
});

app.put('/api/communities/:id', authRequired, (req, res) => {
  const c = get().communities.find((x) => x.id === Number(req.params.id));
  if (!c) return res.status(404).json({ error: 'Сообщество не найдено' });
  if (!isAdminOf(c.id, req.user.id)) return res.status(403).json({ error: 'Нет прав' });
  const fields = ['name', 'description', 'type', 'eventDate', 'eventPlace'];
  fields.forEach((f) => { if (req.body[f] !== undefined) c[f] = req.body[f]; });
  save();
  res.json(communityPayload(c, req.user));
});

app.post('/api/communities/:id/join', authRequired, (req, res) => {
  const c = get().communities.find((x) => x.id === Number(req.params.id));
  if (!c) return res.status(404).json({ error: 'Сообщество не найдено' });
  if (!get().communityMembers.some((m) => m.communityId === c.id && m.userId === req.user.id))
    get().communityMembers.push({ communityId: c.id, userId: req.user.id, role: 'member', eventStatus: null, joinedAt: Date.now() });
  save();
  res.json({ ok: true });
});

app.post('/api/communities/:id/leave', authRequired, (req, res) => {
  get().communityMembers = get().communityMembers.filter(
    (m) => !(m.communityId === Number(req.params.id) && m.userId === req.user.id)
  );
  save();
  res.json({ ok: true });
});

app.post('/api/communities/:id/event-status', authRequired, (req, res) => {
  const { status } = req.body;
  const m = get().communityMembers.find(
    (m) => m.communityId === Number(req.params.id) && m.userId === req.user.id
  );
  if (!m) return res.status(403).json({ error: 'Вы не участник' });
  m.eventStatus = status || null;
  save();
  res.json({ ok: true, eventStatus: m.eventStatus });
});

app.get('/api/communities/:id/members', authOptional, (req, res) => {
  const list = get().communityMembers
    .filter((m) => m.communityId === Number(req.params.id))
    .map((m) => ({ ...publicUser(userById(m.userId)), role: m.role, eventStatus: m.eventStatus || null, joinedAt: m.joinedAt }))
    .filter(Boolean);
  res.json(list);
});

app.post('/api/communities/:id/members/:userId/role', authRequired, (req, res) => {
  const { role } = req.body;
  if (!['admin', 'moderator', 'member'].includes(role)) return res.status(400).json({ error: 'Неверная роль' });
  if (!isAdminOf(Number(req.params.id), req.user.id)) return res.status(403).json({ error: 'Нет прав' });
  const m = get().communityMembers.find(
    (m) => m.communityId === Number(req.params.id) && m.userId === Number(req.params.userId)
  );
  if (!m) return res.status(404).json({ error: 'Участник не найден' });
  m.role = role;
  save();
  res.json({ ok: true });
});

app.post('/api/communities/:id/members/:userId/remove', authRequired, (req, res) => {
  const cid = Number(req.params.id);
  if (!isAdminOf(cid, req.user.id)) return res.status(403).json({ error: 'Нет прав' });
  const c = get().communities.find((x) => x.id === cid);
  get().communityMembers = get().communityMembers.filter(
    (m) => !(m.communityId === cid && m.userId === Number(req.params.userId) && m.userId !== c.ownerId)
  );
  save();
  res.json({ ok: true });
});

// ---------- discussions ----------
app.get('/api/communities/:id/topics', authOptional, (req, res) => {
  const list = get().topics
    .filter((t) => t.communityId === Number(req.params.id))
    .map((t) => ({
      ...t,
      messagesCount: get().topicMessages.filter((m) => m.topicId === t.id).length,
      author: publicUser(userById(t.authorId)),
    }));
  res.json(list);
});

app.post('/api/communities/:id/topics', authRequired, (req, res) => {
  const { title, text } = req.body;
  if (!title) return res.status(400).json({ error: 'Укажите название темы' });
  const t = {
    id: nextId(),
    communityId: Number(req.params.id),
    title,
    text: text || '',
    authorId: req.user.id,
    createdAt: Date.now(),
  };
  get().topics.push(t);
  save();
  res.json(t);
});

app.get('/api/topics/:id', authOptional, (req, res) => {
  const t = get().topics.find((x) => x.id === Number(req.params.id));
  if (!t) return res.status(404).json({ error: 'Тема не найдена' });
  const messages = get().topicMessages
    .filter((m) => m.topicId === t.id)
    .map((m) => ({ ...m, author: publicUser(userById(m.authorId)) }));
  res.json({ ...t, author: publicUser(userById(t.authorId)), messages });
});

app.post('/api/topics/:id/messages', authRequired, (req, res) => {
  const t = get().topics.find((x) => x.id === Number(req.params.id));
  if (!t) return res.status(404).json({ error: 'Тема не найдена' });
  if (!req.body.text) return res.status(400).json({ error: 'Пустое сообщение' });
  const m = {
    id: nextId(),
    topicId: t.id,
    authorId: req.user.id,
    text: req.body.text,
    createdAt: Date.now(),
  };
  get().topicMessages.push(m);
  save();
  res.json({ ...m, author: publicUser(userById(req.user.id)) });
});

app.delete('/api/topics/:id', authRequired, (req, res) => {
  const t = get().topics.find((x) => x.id === Number(req.params.id));
  if (!t) return res.status(404).json({ error: 'Тема не найдена' });
  if (!isAdminOf(t.communityId, req.user.id) && t.authorId !== req.user.id)
    return res.status(403).json({ error: 'Нет прав' });
  get().topics = get().topics.filter((x) => x.id !== t.id);
  get().topicMessages = get().topicMessages.filter((m) => m.topicId !== t.id);
  save();
  res.json({ ok: true });
});

// ---------- market ----------
app.get('/api/communities/:id/products', authOptional, (req, res) => {
  const list = get().products.filter((p) => p.communityId === Number(req.params.id));
  res.json(list);
});

app.post('/api/communities/:id/products', authRequired, upload.single('photo'), (req, res) => {
  if (!isAdminOf(Number(req.params.id), req.user.id))
    return res.status(403).json({ error: 'Товары могут добавлять только администраторы' });
  const { name, price, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Укажите название товара' });
  const p = {
    id: nextId(),
    communityId: Number(req.params.id),
    name,
    price: Number(price) || 0,
    description: description || '',
    photo: fileUrl(req, req.file),
    authorId: req.user.id,
    createdAt: Date.now(),
  };
  get().products.push(p);
  save();
  res.json(p);
});

app.delete('/api/products/:id', authRequired, (req, res) => {
  const p = get().products.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Товар не найден' });
  if (!isAdminOf(p.communityId, req.user.id)) return res.status(403).json({ error: 'Нет прав' });
  get().products = get().products.filter((x) => x.id !== p.id);
  save();
  res.json({ ok: true });
});
// ---------- MESSAGES ----------
function conversationPayload(conv, meId) {
  const db = get();
  const memberRows = db.conversationMembers.filter((m) => m.conversationId === conv.id);
  const members = memberRows.map((m) => ({ ...publicUser(userById(m.userId)), role: m.role }));
  const last = db.messages.filter((m) => m.conversationId === conv.id).sort((a, b) => b.createdAt - a.createdAt)[0];
  const me = memberRows.find((m) => m.userId === meId);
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
  return {
    ...conv,
    members,
    lastMessage: last,
    unread,
    title,
    avatar,
    muted: me?.muted || false,
    pinned: me?.pinned || false,
  };
}

app.get('/api/conversations', authRequired, (req, res) => {
  const db = get();
  const convIds = db.conversationMembers.filter((m) => m.userId === req.user.id).map((m) => m.conversationId);
  const list = db.conversations
    .filter((c) => convIds.includes(c.id))
    .map((c) => conversationPayload(c, req.user.id))
    .sort((a, b) => (b.pinned - a.pinned) || ((b.lastMessage?.createdAt || 0) - (a.lastMessage?.createdAt || 0)));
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
  ids.forEach((uid) => db.conversationMembers.push({ id: nextId(), conversationId: conv.id, userId: uid, role: uid === req.user.id ? 'owner' : 'member', lastReadMessageId: 0, muted: false, pinned: false }));
  save();
  res.json(conversationPayload(conv, req.user.id));
});

app.put('/api/conversations/:id/settings', authRequired, (req, res) => {
  const me = get().conversationMembers.find(
    (m) => m.conversationId === Number(req.params.id) && m.userId === req.user.id
  );
  if (!me) return res.status(403).json({ error: 'Нет доступа' });
  ['muted', 'pinned'].forEach((f) => {
    if (req.body[f] !== undefined) me[f] = Boolean(req.body[f]);
  });
  save();
  res.json({ ok: true, muted: me.muted, pinned: me.pinned });
});

app.get('/api/conversations/:id/messages', authRequired, (req, res) => {
  const db = get();
  const me = db.conversationMembers.find((m) => m.conversationId === Number(req.params.id) && m.userId === req.user.id);
  if (!me) return res.status(403).json({ error: 'Нет доступа' });
  const msgs = db.messages
    .filter((m) => m.conversationId === Number(req.params.id))
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((m) => {
      const fwd = m.forwardedFromId
        ? { ...m.forwarded, author: publicUser(userById(m.forwarded.authorId)) }
        : null;
      const replyToMsg = m.replyTo
        ? (() => {
            const r = db.messages.find((x) => x.id === m.replyTo);
            return r ? { id: r.id, text: r.text, author: publicUser(userById(r.authorId)) } : null;
          })()
        : null;
      return { ...m, author: publicUser(userById(m.authorId)), forwarded: fwd, replyTo: replyToMsg };
    });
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
  const others = db.conversationMembers
    .filter((m) => m.conversationId === convId && m.userId !== req.user.id)
    .map((m) => m.userId);
  if (others.some((uid) => (userById(uid).blocked || []).includes(req.user.id)))
    return res.status(403).json({ error: 'Отправка невозможна: пользователь ограничил переписку' });
  const msg = {
    id: nextId(),
    conversationId: convId,
    authorId: req.user.id,
    text: req.body.text || '',
    attachments: req.body.attachments || [],
    forwarded: req.body.forwarded || null,
    replyTo: Number(req.body.replyTo) || null,
    createdAt: Date.now(),
    edited: false,
  };
  db.messages.push(msg);
  save();
  const payload = {
    ...msg,
    author: publicUser(req.user),
    forwarded: msg.forwarded ? { ...msg.forwarded, author: publicUser(userById(msg.forwarded.authorId)) } : null,
  };
  io.to(`conv:${convId}`).emit('message:new', payload);
  db.conversationMembers
    .filter((m) => m.conversationId === convId && m.userId !== req.user.id && !m.muted)
    .forEach((m) => io.to(`user:${m.userId}`).emit('conversation:update', conversationPayload(db.conversations.find((c) => c.id === convId), m.userId)));
  res.json(payload);
});

app.get('/api/messages/search', authRequired, (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const db = get();
  if (!q) return res.json([]);
  const myConvIds = db.conversationMembers.filter((m) => m.userId === req.user.id).map((m) => m.conversationId);
  const found = db.messages
    .filter((m) => myConvIds.includes(m.conversationId) && m.text.toLowerCase().includes(q))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 30)
    .map((m) => {
      const conv = db.conversations.find((c) => c.id === m.conversationId);
      return { ...m, author: publicUser(userById(m.authorId)), conversationTitle: conversationPayload(conv, req.user.id).title };
    });
  res.json(found);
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

// ---------- MEDIA: albums/photos ----------
app.get('/api/photos/:type(user|community)/:id', authOptional, (req, res) => {
  const db = get();
  const ownerId = Number(req.params.id);
  const albums = db.albums.filter((a) => a.ownerType === req.params.type && a.ownerId === ownerId);
  const photos = db.photos
    .filter((p) => p.ownerType === req.params.type && p.ownerId === ownerId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((p) => {
      const comments = db.photoComments.filter((c) => c.photoId === p.id);
      return {
        ...p,
        likesCount: (p.likes || []).length,
        liked: (p.likes || []).includes(req.user ? req.user.id : -1),
        commentsCount: comments.length,
      };
    });
  res.json({ albums, photos });
});

app.post('/api/photos/:type(user|community)/:id', authRequired, upload.array('photos', 20), (req, res) => {
  const db = get();
  const ownerType = req.params.type;
  const ownerId = Number(req.params.id);
  if (ownerType === 'user' && ownerId !== req.user.id) return res.status(403).json({ error: 'Нет прав' });
  if (ownerType === 'community' && !isAdminOf(ownerId, req.user.id)) return res.status(403).json({ error: 'Нет прав' });
  const created = (req.files || []).map((f) => {
    const p = { id: nextId(), ownerType, ownerId, url: fileUrl(req, f), likes: [], createdAt: Date.now() };
    db.photos.push(p);
    return p;
  });
  save();
  res.json(created);
});

app.post('/api/photos/:id/like', authRequired, (req, res) => {
  const p = get().photos.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Фото не найдено' });
  p.likes = p.likes || [];
  const i = p.likes.indexOf(req.user.id);
  if (i === -1) p.likes.push(req.user.id);
  else p.likes.splice(i, 1);
  save();
  res.json({ likesCount: p.likes.length, liked: i === -1 });
});

app.get('/api/photos/:id/comments', authOptional, (req, res) => {
  const list = get()
    .photoComments.filter((c) => c.photoId === Number(req.params.id))
    .map((c) => ({ ...c, author: publicUser(userById(c.authorId)) }));
  res.json(list);
});

app.post('/api/photos/:id/comments', authRequired, (req, res) => {
  const p = get().photos.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Фото не найдено' });
  if (!req.body.text) return res.status(400).json({ error: 'Пустой комментарий' });
  const c = {
    id: nextId(),
    photoId: p.id,
    authorId: req.user.id,
    text: req.body.text,
    createdAt: Date.now(),
  };
  get().photoComments.push(c);
  save();
  res.json({ ...c, author: publicUser(req.user) });
});

app.delete('/api/photos/:id', authRequired, (req, res) => {
  const p = get().photos.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Фото не найдено' });
  if (p.ownerType === 'user' && p.ownerId !== req.user.id) return res.status(403).json({ error: 'Нет прав' });
  if (p.ownerType === 'community' && !isAdminOf(p.ownerId, req.user.id)) return res.status(403).json({ error: 'Нет прав' });
  get().photos = get().photos.filter((x) => x.id !== p.id);
  get().photoComments = get().photoComments.filter((c) => c.photoId !== p.id);
  save();
  res.json({ ok: true });
});

// ---------- AUDIO ----------
app.get('/api/audios', authOptional, (req, res) => {
  const db = get();
  res.json(
    [...db.audios]
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((a) => ({
        ...a,
        author: publicUser(userById(a.authorId)),
        likesCount: (a.likes || []).length,
        liked: (a.likes || []).includes(req.user ? req.user.id : -1),
        mine: a.addedBy === (req.user && req.user.id),
      }))
  );
});

app.post('/api/audios', authRequired, upload.single('audio'), (req, res) => {
  const { title, artist } = req.body;
  const db = get();
  const a = {
    id: nextId(),
    title: title || 'Без названия',
    artist: artist || 'Неизвестный исполнитель',
    url: fileUrl(req, req.file),
    authorId: req.user.id,
    addedBy: req.user.id,
    likes: [],
    createdAt: Date.now(),
  };
  db.audios.push(a);
  save();
  res.json({ ...a, author: publicUser(req.user) });
});

app.post('/api/audios/:id/like', authRequired, (req, res) => {
  const a = get().audios.find((x) => x.id === Number(req.params.id));
  if (!a) return res.status(404).json({ error: 'Аудио не найдено' });
  a.likes = a.likes || [];
  const i = a.likes.indexOf(req.user.id);
  if (i === -1) a.likes.push(req.user.id);
  else a.likes.splice(i, 1);
  save();
  res.json({ likesCount: a.likes.length, liked: i === -1 });
});

app.post('/api/audios/:id/add', authRequired, (req, res) => {
  const db = get();
  const a = db.audios.find((x) => x.id === Number(req.params.id));
  if (!a) return res.status(404).json({ error: 'Аудио не найдено' });
  if (a.addedBy === req.user.id) return res.json({ ok: true, added: true });
  const copy = {
    id: nextId(),
    title: a.title,
    artist: a.artist,
    url: a.url,
    authorId: req.user.id,
    addedBy: req.user.id,
    likes: [],
    createdAt: Date.now(),
  };
  db.audios.push(copy);
  save();
  res.json({ ok: true, added: true, id: copy.id });
});

app.delete('/api/audios/:id', authRequired, (req, res) => {
  const db = get();
  const a = db.audios.find((x) => x.id === Number(req.params.id));
  if (!a || a.addedBy !== req.user.id) return res.status(403).json({ error: 'Нет прав' });
  db.audios = db.audios.filter((x) => x.id !== a.id);
  save();
  res.json({ ok: true });
});

// ---------- VIDEO ----------
app.get('/api/videos', authOptional, (req, res) => {
  const db = get();
  res.json(
    [...db.videos]
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((v) => ({
        ...v,
        author: publicUser(userById(v.authorId)),
        likesCount: (v.likes || []).length,
        liked: (v.likes || []).includes(req.user ? req.user.id : -1),
      }))
  );
});

app.post('/api/videos', authRequired, upload.single('video'), (req, res) => {
  const { title, kind } = req.body;
  const db = get();
  const v = {
    id: nextId(),
    title: title || 'Без названия',
    kind: kind || 'video',
    url: fileUrl(req, req.file),
    authorId: req.user.id,
    likes: [],
    views: 0,
    createdAt: Date.now(),
  };
  db.videos.push(v);
  save();
  res.json({ ...v, author: publicUser(req.user) });
});

app.post('/api/videos/:id/like', authRequired, (req, res) => {
  const v = get().videos.find((x) => x.id === Number(req.params.id));
  if (!v) return res.status(404).json({ error: 'Видео не найдено' });
  v.likes = v.likes || [];
  const i = v.likes.indexOf(req.user.id);
  if (i === -1) v.likes.push(req.user.id);
  else v.likes.splice(i, 1);
  save();
  res.json({ likesCount: v.likes.length, liked: i === -1 });
});

app.post('/api/videos/:id/view', authOptional, (req, res) => {
  const v = get().videos.find((x) => x.id === Number(req.params.id));
  if (!v) return res.status(404).json({ error: 'Видео не найдено' });
  v.views = (v.views || 0) + 1;
  save();
  res.json({ views: v.views });
});

// ---------- STORIES ----------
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

app.delete('/api/stories/:id', authRequired, (req, res) => {
  const s = get().stories.find((x) => x.id === Number(req.params.id));
  if (!s || s.authorId !== req.user.id) return res.status(403).json({ error: 'Нет прав' });
  get().stories = get().stories.filter((x) => x.id !== s.id);
  save();
  res.json({ ok: true });
});

// ---------- NOTES ----------
app.get('/api/notes', authOptional, (req, res) => {
  const ownerId = Number(req.query.ownerId || (req.user && req.user.id));
  const list = get()
    .notes.filter((n) => n.authorId === ownerId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((n) => ({ ...n, author: publicUser(userById(n.authorId)) }));
  res.json(list);
});

app.post('/api/notes', authRequired, (req, res) => {
  const { title, text } = req.body;
  if (!title) return res.status(400).json({ error: 'Укажите заголовок' });
  const n = { id: nextId(), authorId: req.user.id, title, text: text || '', createdAt: Date.now() };
  get().notes.push(n);
  save();
  res.json({ ...n, author: publicUser(req.user) });
});

app.put('/api/notes/:id', authRequired, (req, res) => {
  const n = get().notes.find((x) => x.id === Number(req.params.id));
  if (!n || n.authorId !== req.user.id) return res.status(403).json({ error: 'Нет прав' });
  ['title', 'text'].forEach((f) => { if (req.body[f] !== undefined) n[f] = req.body[f]; });
  save();
  res.json(n);
});

app.delete('/api/notes/:id', authRequired, (req, res) => {
  const n = get().notes.find((x) => x.id === Number(req.params.id));
  if (!n || n.authorId !== req.user.id) return res.status(403).json({ error: 'Нет прав' });
  get().notes = get().notes.filter((x) => x.id !== n.id);
  save();
  res.json({ ok: true });
});

// ---------- GIFTS ----------
const GIFT_CATALOG = [
  { id: 'balloon', emoji: '🎈', name: 'Шарик' },
  { id: 'giftbox', emoji: '🎁', name: 'Подарок' },
  { id: 'flowers', emoji: '💐', name: 'Букет' },
  { id: 'teddy', emoji: '🧸', name: 'Мишка' },
  { id: 'chocolate', emoji: '🍫', name: 'Шоколад' },
  { id: 'rocket', emoji: '🚀', name: 'Ракета' },
  { id: 'trophy', emoji: '🏆', name: 'Кубок' },
  { id: 'coffee', emoji: '☕', name: 'Кофе' },
  { id: 'guitar', emoji: '🎸', name: 'Гитара' },
  { id: 'crown', emoji: '👑', name: 'Корона' },
  { id: 'heart', emoji: '💖', name: 'Сердце' },
  { id: 'rainbow', emoji: '🌈', name: 'Радуга' },
];

app.get('/api/gifts/catalog', authRequired, (req, res) => res.json(GIFT_CATALOG));

app.post('/api/gifts/send', authRequired, (req, res) => {
  const { userId, giftId, message } = req.body;
  const target = userById(Number(userId));
  if (!target) return res.status(404).json({ error: 'Пользователь не найден' });
  const gift = GIFT_CATALOG.find((g) => g.id === giftId);
  if (!gift) return res.status(400).json({ error: 'Подарок не найден' });
  const g = {
    id: nextId(),
    fromId: req.user.id,
    toId: target.id,
    giftId,
    emoji: gift.emoji,
    name: gift.name,
    message: message || '',
    createdAt: Date.now(),
  };
  get().gifts.push(g);
  save();
  notify(target.id, 'gift', `${publicUser(req.user).fullName} отправил вам подарок ${gift.emoji}`, `/profile/${req.user.id}`);
  res.json(g);
});

app.get('/api/gifts/:userId', authOptional, (req, res) => {
  const list = get()
    .gifts.filter((g) => g.toId === Number(req.params.userId))
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((g) => ({ ...g, from: publicUser(userById(g.fromId)) }));
  res.json(list);
});

// ---------- DOCS ----------
app.get('/api/docs', authRequired, (req, res) => {
  const list = get()
    .docs.filter((d) => d.ownerId === req.user.id)
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json(list);
});

app.post('/api/docs', authRequired, upload.single('doc'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Файл не выбран' });
  const d = {
    id: nextId(),
    ownerId: req.user.id,
    title: req.body.title || req.file.originalname || 'Документ',
    url: fileUrl(req, req.file),
    size: req.file.size,
    mime: req.file.mimetype,
    createdAt: Date.now(),
  };
  get().docs.push(d);
  save();
  res.json(d);
});

app.delete('/api/docs/:id', authRequired, (req, res) => {
  const d = get().docs.find((x) => x.id === Number(req.params.id));
  if (!d || d.ownerId !== req.user.id) return res.status(403).json({ error: 'Нет прав' });
  get().docs = get().docs.filter((x) => x.id !== d.id);
  save();
  res.json({ ok: true });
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
    const payload = require('jsonwebtoken').verify(token, SECRET);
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
