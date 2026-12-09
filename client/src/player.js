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
const listeners = new Set();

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
  state.duration = 0;
  a.src = track.url;
  a.play().catch(() => {});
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
