// ---------- Источник музыки SoundCloud через NewPipeExtractor ----------
// Поиск и извлечение потоков выполняет Java-сервис newpipe-service
// (обёртка над библиотекой NewPipeExtractor), этот модуль — его клиент
// и прокси для HLS-плейлистов (у CDN SoundCloud нет CORS-заголовков).

const path = require('path');
const { spawn } = require('child_process');

const NP_SERVICE_URL = process.env.NEWPIPE_SERVICE_URL || 'http://127.0.0.1:8081';
const NP_JARS = [
  process.env.NEWPIPE_SERVICE_JAR,
  path.join(__dirname, '..', 'newpipe-service', 'target', 'newpipe-service.jar'),
  path.join(__dirname, '..', 'newpipe-service', 'newpipe-service.jar'),
].filter(Boolean);
const NP_JAR = NP_JARS.find((p) => require('fs').existsSync(p)) || NP_JARS[1];

const SC_URL_RE = /^https:\/\/(www\.)?soundcloud\.com\//;
const SC_HOSTS = ['.sndcdn.com', '.soundcloud.com', '.soundcloud.cloud', 'soundcloud.com'];

let startingService = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function health() {
  try {
    const r = await fetch(`${NP_SERVICE_URL}/health`, { signal: AbortSignal.timeout(2000) });
    return r.ok;
  } catch (e) {
    return false;
  }
}

// Автозапуск собранного newpipe-service.jar, если он есть рядом.
function ensureService() {
  if (startingService) return startingService;
  startingService = (async () => {
    if (await health()) return;
    if (!require('fs').existsSync(NP_JAR)) {
      throw new Error('Сервис NewPipeExtractor не запущен: установите Java 17+ (jar уже в репозитории) или соберите его (mvn -q package в newpipe-service)');
    }
    const child = spawn('java', ['-jar', NP_JAR], {
      stdio: 'ignore',
      detached: true,
      env: { ...process.env, NP_PORT: new URL(NP_SERVICE_URL).port || '8081' },
    });
    child.on('error', () => {});
    child.unref();
    for (let i = 0; i < 20; i++) {
      await sleep(500);
      if (await health()) return;
    }
    throw new Error('Сервис NewPipeExtractor не отвечает после запуска');
  })();
  const clear = () => { startingService = null; };
  startingService.then(clear, clear);
  return startingService;
}

async function npGet(endpoint, params) {
  await ensureService();
  const qs = new URLSearchParams(params).toString();
  const r = await fetch(`${NP_SERVICE_URL}${endpoint}${qs ? '?' + qs : ''}`, { signal: AbortSignal.timeout(60000) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `Ошибка сервиса NewPipeExtractor (${r.status})`);
  return data;
}

function mapTracks(items) {
  return (items || []).map((item, i) => ({
    id: `sc-${i}-${item.url}`,
    source: 'soundcloud',
    title: item.title || 'Без названия',
    artist: item.artist || 'Неизвестный исполнитель',
    duration: item.duration || 0,
    cover: item.cover || '',
    url: item.url,
  }));
}

async function search(q, limit = 20) {
  const data = await npGet('/sc/search', { q, limit });
  return mapTracks(data.items);
}

// Главная лента музыки — популярные треки по чартам.
async function charts(limit = 30) {
  const data = await npGet('/sc/charts', { limit });
  return mapTracks(data.items);
}

// Выбор лучшего потока: сначала прямой (progressive), затем HLS с максимальным битрейтом.
function pickStream(streams) {
  const progressive = streams
    .filter((s) => s.delivery === 'PROGRESSIVE_HTTP' && s.url)
    .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
  if (progressive.length) {
    return { type: 'progressive', url: progressive[0].url };
  }
  const hls = streams
    .filter((s) => s.delivery === 'HLS' && s.url)
    .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
  if (hls.length) {
    return { type: 'hls', url: hls[0].url };
  }
  return null;
}

async function resolve(url) {
  const data = await npGet('/sc/stream', { url });
  const stream = pickStream(data.streams || []);
  if (!stream) throw new Error('У трека нет доступных аудиопотоков');
  return {
    type: stream.type,
    url: stream.url,
    title: data.title || '',
    artist: data.artist || '',
    duration: data.duration || 0,
    cover: data.cover || '',
  };
}

function isAllowedHost(rawUrl) {
  try {
    const { hostname } = new URL(rawUrl);
    return SC_HOSTS.some((h) => hostname === h || hostname.endsWith(h));
  } catch (e) {
    return false;
  }
}

const PROXY_PATH = '/api/music/hls?u=';

function wrapProxy(url) {
  return `${PROXY_PATH}${encodeURIComponent(url)}`;
}

// Прокси HLS: плейлисты перезаписываются на локальные ссылки, сегменты
// (и init-части fMP4) отдаются как бинарный поток с пробросом Range.
async function proxyHls(rawUrl, range) {
  if (!isAllowedHost(rawUrl)) {
    throw new Error('Ссылка не относится к SoundCloud');
  }
  const upstream = await fetch(rawUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', ...(range ? { Range: range } : {}) },
    signal: AbortSignal.timeout(60000),
  });
  if (!upstream.ok && upstream.status !== 206) {
    throw new Error(`SoundCloud вернул HTTP ${upstream.status}`);
  }
  const contentType = upstream.headers.get('content-type') || '';
  const baseHeaders = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
  };
  if (upstream.headers.get('content-range')) baseHeaders['Content-Range'] = upstream.headers.get('content-range');

  if (contentType.includes('mpegurl')) {
    const text = await upstream.text();
    const rewritten = text
      .split('\n')
      .map((line) => {
        const t = line.trim();
        if (!t) return line;
        if (t.startsWith('#')) {
          return line.replace(/URI="([^"]+)"/g, (m, uri) => {
            const abs = new URL(uri, rawUrl).toString();
            return isAllowedHost(abs) ? `URI="${wrapProxy(abs)}"` : m;
          });
        }
        const abs = new URL(t, rawUrl).toString();
        return isAllowedHost(abs) ? wrapProxy(abs) : '';
      })
      .join('\n');
    return { status: 200, headers: baseHeaders, body: rewritten };
  }
  const body = Buffer.from(await upstream.arrayBuffer());
  return { status: upstream.status, headers: baseHeaders, body };
}

module.exports = { search, charts, resolve, proxyHls, isSoundCloudTrackUrl: (u) => SC_URL_RE.test(u || '') };
