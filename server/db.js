const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

const empty = () => ({
  users: [],
  friendships: [],
  posts: [],
  comments: [],
  communities: [],
  communityMembers: [],
  conversations: [],
  conversationMembers: [],
  messages: [],
  albums: [],
  photos: [],
  audios: [],
  videos: [],
  stories: [],
  notifications: [],
  follows: [],
  bookmarks: [],
  topics: [],
  topicMessages: [],
  products: [],
  photoComments: [],
  notes: [],
  gifts: [],
  docs: [],
  sessions: [],
  loginHistory: [],
  transactions: [],
  reports: [],
  adminLogs: [],
  settings: { season: 'auto' },
  lyricsCache: [],
  counters: { id: 1 },
});

let db;

function load() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DATA_FILE)) {
    try {
      db = { ...empty(), ...JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) };
      return db;
    } catch (e) {
      console.error('DB parse error, starting fresh', e);
    }
  }
  db = empty();
  save();
  return db;
}

let saveTimer = null;
function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    fs.writeFileSync(DATA_FILE, JSON.stringify(db));
  }, 50);
}

function nextId() {
  const id = db.counters.id++;
  save();
  return id;
}

module.exports = { load, save, nextId, get: () => db };
