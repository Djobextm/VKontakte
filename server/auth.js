const jwt = require('jsonwebtoken');
const { get, save } = require('./db');

const SECRET = process.env.JWT_SECRET || 'svyaz-dev-secret-change-me';

function sign(user, sid) {
  return jwt.sign({ id: user.id, sid }, SECRET, { expiresIn: '30d' });
}

function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Не авторизован' });
  try {
    const payload = jwt.verify(token, SECRET);
    const user = get().users.find((u) => u.id === payload.id);
    if (!user) return res.status(401).json({ error: 'Пользователь не найден' });
    if (user.isBlocked) return res.status(403).json({ error: 'Аккаунт заблокирован администратором' });
    if (payload.sid) {
      const session = get().sessions.find((s) => s.id === payload.sid && s.userId === user.id);
      if (!session || session.terminated) return res.status(401).json({ error: 'Сессия завершена' });
      session.lastActive = Date.now();
      save();
      req.sessionId = session.id;
    }
    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Сессия истекла' });
  }
}

function authOptional(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      const payload = jwt.verify(token, SECRET);
      const user = get().users.find((u) => u.id === payload.id) || null;
      if (user && !user.isBlocked) {
        if (payload.sid) {
          const session = get().sessions.find((s) => s.id === payload.sid && s.userId === user.id);
          if (session && !session.terminated) {
            req.user = user;
            req.sessionId = session.id;
          }
        } else {
          req.user = user;
        }
      }
    } catch (e) {
      req.user = null;
    }
  }
  next();
}

module.exports = { sign, authRequired, authOptional, SECRET };
