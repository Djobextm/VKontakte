import { usePlayer, toggle, next, prev, seek, setVolume } from '../player';
import { api } from '../api';
import { useState } from 'react';
import { IconHeart, IconPlay, IconPause, IconPrev, IconNext, IconVolume, IconNote, IconLyrics } from './icons';
import LyricsPanel from './LyricsPanel';

function fmt(t) {
  if (!t || !isFinite(t)) return '0:00';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---------- Мини-плеер как в VK (слева внизу) + текст песни по словам ----------
export default function PlayerBar() {
  const { track, playing, currentTime, duration, volume } = usePlayer();
  const [likeBusy, setLikeBusy] = useState(false);
  const [liked, setLiked] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);
  if (!track) return null;

  const like = async () => {
    if (!track.dbId || likeBusy) return;
    setLikeBusy(true);
    try {
      const r = await api(`/api/audios/${track.dbId}/like`, { method: 'POST' });
      setLiked(r.liked);
    } catch (e) {}
    setLikeBusy(false);
  };

  return (
    <>
      {showLyrics && track.lyrics && (
        <div className="playerbar-lyrics">
          <div className="playerbar-lyrics__head">
            <b>Текст песни</b>
            <button className="playerbar-lyrics__close" onClick={() => setShowLyrics(false)}>×</button>
          </div>
          <LyricsPanel lyrics={track.lyrics} currentTime={currentTime} />
        </div>
      )}
      <div className="playerbar">
        <div className="playerbar__main">
          <div className="playerbar__cover">
            {playing && <span className="playerbar__cover-eq" />}
            <IconNote />
          </div>
          <div className="playerbar__controls">
            <button className="playerbar__btn" onClick={prev} title="Предыдущий"><IconPrev size={14} /></button>
            <button className="playerbar__btn playerbar__btn--play" onClick={toggle} title={playing ? 'Пауза' : 'Играть'}>
              {playing ? <IconPause size={13} /> : <IconPlay size={13} className="playerbar__playicon" />}
            </button>
            <button className="playerbar__btn" onClick={next} title="Следующий"><IconNext size={14} /></button>
          </div>
          <div className="playerbar__meta">
            <div className="playerbar__title">{track.title}</div>
            <div className="playerbar__artist">{track.artist}</div>
          </div>
          {track.dbId && (
            <button className={'playerbar__like' + (liked ? ' liked' : '')} onClick={like} title="Мне нравится">
              <IconHeart liked={liked} size={16} />
            </button>
          )}
          {track.lyrics && (
            <button
              className={'playerbar__lyrics-btn' + (showLyrics ? ' active' : '')}
              onClick={() => setShowLyrics((v) => !v)}
              title="Текст песни"
            >
              <IconLyrics size={16} />
            </button>
          )}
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
        </div>
        <div
          className="playerbar__progress"
          title={`${fmt(currentTime)} / ${fmt(duration)}`}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            seek(((e.clientX - r.left) / r.width) * duration);
          }}
        >
          <div className="playerbar__progress-fill" style={{ width: duration ? `${(currentTime / duration) * 100}%` : '0%' }} />
        </div>
      </div>
    </>
  );
}
