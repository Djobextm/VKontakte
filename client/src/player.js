import { useEffect, useState } from 'react';

// ---------- Глобальный аудиоплеер (синглтон) ----------
const state = {
  track: null,
  queue: [],
  playing: false,
  currentTime: 0,
  duration: 0,
  volume: 0.8,
};

let audio = null;
let hls = null;
let playToken = 0;
const listeners = new Set();

// Треки SoundCloud приходят ссылками на страницу, которую плеер не играет
// напрямую: перед воспроизведением сервер отдаёт прямой поток или HLS-плейлист.
const SC_URL_RE = /^https:\/\/(www\.)?soundcloud\.com\//;
export const isSoundCloudUrl = (u) => SC_URL_RE.test(u || '');

function destroyHls() {
  if (hls) {
    hls.destroy();
    hls = null;
  }
}

async function attachSource(track) {
  const a = ensure();
  const token = ++playToken;
  destroyHls();
  let url = track.url;
  let isHls = false;
  if (isSoundCloudUrl(url)) {
    try {
      const r = await fetch(`/api/music/stream?url=${encodeURIComponent(url)}`);
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Не удалось получить поток');
      if (token !== playToken) return;
      url = data.url;
      isHls = data.type === 'hls';
      if (data.duration && !track.duration) {
        track.duration = data.duration;
        state.duration = data.duration;
      }
      if (data.cover && !track.cover) {
        track.cover = data.cover;
        if (state.track && state.track.url === track.url) {
          state.track = { ...state.track, cover: data.cover };
          emit();
        }
      }
    } catch (e) {
      state.playing = false;
      emit();
      return;
    }
  }
  const nativeHls = a.canPlayType('application/vnd.apple.mpegurl');
  if (isHls && !nativeHls) {
    try {
      const { default: Hls } = await import('hls.js');
      if (token !== playToken) return;
      if (Hls.isSupported()) {
        hls = new Hls({ maxBufferLength: 30 });
        hls.loadSource(url);
        hls.attachMedia(a);
        a.play().catch(() => {});
        return;
      }
    } catch (e) {
      if (token !== playToken) return;
    }
  }
  a.src = url;
  a.play().catch(() => {});
}

function ensure() {
  if (audio) return audio;
  audio = new Audio();
  audio.volume = state.volume;
  audio.addEventListener('timeupdate', () => {
    state.currentTime = audio.currentTime;
    emit();
  });
  audio.addEventListener('durationchange', () => {
    state.duration = audio.duration || 0;
    emit();
  });
  audio.addEventListener('play', () => {
    state.playing = true;
    emit();
  });
  audio.addEventListener('pause', () => {
    state.playing = false;
    emit();
  });
  audio.addEventListener('ended', () => {
    next();
  });
  return audio;
}

function emit() {
  listeners.forEach((l) => l({ ...state }));
}

export function play(track, queue = []) {
  const a = ensure();
  if (state.track && track.id === state.track.id && track.url === state.track.url) {
    toggle();
    return;
  }
  state.track = track;
  state.queue = queue.length ? queue : [track];
  state.currentTime = 0;
  state.duration = track.duration || 0;
  a.pause();
  state.playing = false;
  emit();
  attachSource(track);
}

// Обновляет данные текущего трека (лайк, обложка и т.п.) во всех подписчиках
export function updateCurrentTrack(patch) {
  if (!state.track) return;
  state.track = { ...state.track, ...patch };
  emit();
}

export function toggle() {
  const a = ensure();
  if (!state.track) return;
  if (a.paused) a.play().catch(() => {});
  else a.pause();
}

export function next() {
  if (!state.track || state.queue.length < 2) {
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    return;
  }
  const i = state.queue.findIndex((t) => t.id === state.track.id && t.url === state.track.url);
  const t = state.queue[(i + 1) % state.queue.length];
  play(t, state.queue);
}

export function prev() {
  if (!state.track) return;
  if (audio && audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  if (state.queue.length < 2) return;
  const i = state.queue.findIndex((t) => t.id === state.track.id && t.url === state.track.url);
  const t = state.queue[(i - 1 + state.queue.length) % state.queue.length];
  play(t, state.queue);
}

export function seek(t) {
  if (audio) audio.currentTime = t;
  state.currentTime = t;
  emit();
}

export function setVolume(v) {
  state.volume = v;
  if (audio) audio.volume = v;
  emit();
}

export function getState() {
  return { ...state };
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function usePlayer() {
  const [s, setS] = useState(getState());
  useEffect(() => subscribe(setS), []);
  return s;
}

export function useAudioDuration(url) {
  const [duration, setDuration] = useState(0);
  useEffect(() => {
    if (!url || isSoundCloudUrl(url)) return undefined;
    let alive = true;
    const a = new Audio();
    a.preload = 'metadata';
    a.src = url;
    const onMeta = () => {
      if (alive && a.duration && isFinite(a.duration)) setDuration(a.duration);
    };
    a.addEventListener('loadedmetadata', onMeta);
    return () => {
      alive = false;
      a.removeEventListener('loadedmetadata', onMeta);
      a.src = '';
    };
  }, [url]);
  return duration;
}
