import { useEffect, useRef, useState } from 'react';
import { usePlayer, toggle, next, prev, seek, setVolume, updateCurrentTrack } from '../player';
import { api } from '../api';
import { IconHeart, IconPlay, IconPause, IconPrev, IconNext, IconVolume, IconNote, IconLyrics, IconChevronDown } from './icons';
import LyricsPanel from './LyricsPanel';

function fmt(t) {
  if (!t || !isFinite(t)) return '0:00';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

const GRADS = [
  'linear-gradient(135deg,#4986cc,#7f5bd5)',
  'linear-gradient(135deg,#e0642f,#d6a72c)',
  'linear-gradient(135deg,#3aa66b,#2b8fb0)',
  'linear-gradient(135deg,#c94f8c,#7a4fd6)',
  'linear-gradient(135deg,#3f8ae0,#41c3d6)',
  'linear-gradient(135deg,#d6524f,#e08b3a)',
];

function coverGrad(id) {
  let h = 0;
  const s = String(id || 'x');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
  return GRADS[h % GRADS.length];
}

// Обложка большего размера для плеера (SoundCloud отдаёт миниатюры с суффиксом размера)
function coverSrc(url, size = 't500x500') {
  if (!url) return '';
  return url.replace(/-(mini|badge|small|tiny|large|t\d+x\d+)\.jpg$/, `-${size}.jpg`);
}

// ---------- Плеер: мини-панель + полноэкранный режим, адаптив под телефон и ПК ----------
export default function PlayerBar() {
  const { track, playing, currentTime, duration, volume } = usePlayer();
  const [likeBusy, setLikeBusy] = useState(false);
  const [liked, setLiked] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);
  const [full, setFull] = useState(false);
  const progressRef = useRef(null);
  const dragging = useRef(false);

  useEffect(() => {
    if (!full) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setFull(false);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [full]);

  // Синхронизация «нравится» с данными трека (при смене трека)
  useEffect(() => {
    setLiked(!!track?.liked);
    setShowLyrics(false);
  }, [track && track.id, track && track.url]);

  if (!track) return null;

  const like = async () => {
    if (likeBusy) return;
    setLikeBusy(true);
    try {
      const r = track.dbId
        ? await api(`/audios/${track.dbId}/like`, { method: 'POST' })
        : await api('/audios/like-url', {
            method: 'POST',
            body: { title: track.title, artist: track.artist, url: track.url, duration: track.duration || 0, cover: track.cover || '' },
          });
      setLiked(r.liked);
      updateCurrentTrack({ dbId: r.id, liked: r.liked });
    } catch (e) {}
    setLikeBusy(false);
  };

  const seekFromEvent = (e) => {
    const el = progressRef.current;
    if (!el || !duration || !isFinite(duration)) return;
    const r = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    seek(ratio * duration);
  };
  const onDown = (e) => {
    dragging.current = true;
    if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId);
    seekFromEvent(e);
  };
  const onMove = (e) => {
    if (dragging.current) seekFromEvent(e);
  };
  const onUp = () => {
    dragging.current = false;
  };

  const grad = coverGrad(track.id || track.url);

  const likeBtn = (size) => (
    <button className={'playerbar__like' + (liked ? ' liked' : '')} onClick={like} title="Мне нравится">
      <IconHeart liked={liked} size={size} />
    </button>
  );

  const lyricsBtn = (cls, size) => (
    <button
      className={cls + (showLyrics ? ' active' : '')}
      onClick={() => setShowLyrics((v) => !v)}
      title="Текст песни"
    >
      <IconLyrics size={size} />
    </button>
  );

  const volumeCtrl = (
    <div className="playerbar__vol-wrap" title={`Громкость: ${Math.round(volume * 100)}%`}>
      <span className="playerbar__vol-icon"><IconVolume size={15} /></span>
      <input
        className="playerbar__vol"
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={volume}
        onChange={(e) => setVolume(Number(e.target.value))}
      />
    </div>
  );

  const openFull = () => setFull(true);

  const coverImg = (size) =>
    track.cover ? <img className="playerbar__coverimg" src={coverSrc(track.cover, size)} alt="" /> : <IconNote />;

  return (
    <>
      {showLyrics && !full && (
        <div className="playerbar-lyrics">
          <div className="playerbar-lyrics__head">
            <b>Текст песни</b>
            <button className="playerbar-lyrics__close" onClick={() => setShowLyrics(false)}>×</button>
          </div>
          <LyricsPanel track={track} currentTime={currentTime} />
        </div>
      )}
      {!full && (
        <div className="playerbar">
          <div className="playerbar__main">
            <button className="playerbar__open" onClick={openFull} title="Развернуть плеер">
              <span className="playerbar__cover" style={{ background: grad }}>
                {playing && <span className="playerbar__cover-eq" />}
                {coverImg('t200x200')}
              </span>
            </button>
            <div className="playerbar__controls">
              <button className="playerbar__btn playerbar__btn--prev" onClick={prev} title="Предыдущий"><IconPrev size={14} /></button>
              <button className="playerbar__btn playerbar__btn--play" onClick={toggle} title={playing ? 'Пауза' : 'Играть'}>
                {playing ? <IconPause size={13} /> : <IconPlay size={13} className="playerbar__playicon" />}
              </button>
              <button className="playerbar__btn" onClick={next} title="Следующий"><IconNext size={14} /></button>
            </div>
            <button className="playerbar__meta playerbar__meta--click" onClick={openFull} title="Развернуть плеер">
              <span className="playerbar__title">{track.title}</span>
              <span className="playerbar__artist">{track.artist}</span>
            </button>
            {likeBtn(16)}
            {lyricsBtn('playerbar__lyrics-btn', 16)}
            {volumeCtrl}
          </div>
          <div
            ref={progressRef}
            className="playerbar__progress"
            title={`${fmt(currentTime)} / ${fmt(duration)}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
          >
            <div className="playerbar__progress-fill" style={{ width: duration ? `${(currentTime / duration) * 100}%` : '0%' }} />
          </div>
        </div>
      )}
      {full && (
        <div className="fullplayer">
          <div className="fullplayer__bg" style={{ background: grad }} />
          <button className="fullplayer__close" onClick={() => setFull(false)} title="Свернуть (Esc)">
            <IconChevronDown size={24} />
          </button>
          <div className="fullplayer__body">
            <div className="fullplayer__cover" style={{ background: grad }}>
              {coverImg('t500x500')}
            </div>
            <div className="fullplayer__meta">
              <b className="fullplayer__title">{track.title}</b>
              <span className="fullplayer__artist">{track.artist}</span>
            </div>
            {showLyrics && (
              <div className="fullplayer__lyrics">
                <LyricsPanel track={track} currentTime={currentTime} />
              </div>
            )}
            <div className="fullplayer__progress-wrap">
              <span className="fullplayer__time">{fmt(currentTime)}</span>
              <div
                ref={progressRef}
                className="fullplayer__progress"
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
              >
                <div className="fullplayer__progress-fill" style={{ width: duration ? `${(currentTime / duration) * 100}%` : '0%' }} />
              </div>
              <span className="fullplayer__time">{fmt(duration)}</span>
            </div>
            <div className="fullplayer__controls">
              <button className="fullplayer__ctrl" onClick={prev} title="Предыдущий"><IconPrev size={26} /></button>
              <button className="fullplayer__ctrl fullplayer__ctrl--play" onClick={toggle} title={playing ? 'Пауза' : 'Играть'}>
                {playing ? <IconPause size={28} /> : <IconPlay size={28} className="fullplayer__playicon" />}
              </button>
              <button className="fullplayer__ctrl" onClick={next} title="Следующий"><IconNext size={26} /></button>
            </div>
            <div className="fullplayer__extra">
              {likeBtn(20)}
              {lyricsBtn('fullplayer__lyrics-btn', 20)}
              {volumeCtrl}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
