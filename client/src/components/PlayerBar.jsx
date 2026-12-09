import { usePlayer, toggle, next, prev, seek, setVolume } from '../player';
import { api } from '../api';
import { useState } from 'react';
import { IconHeart, IconPlay, IconPause, IconPrev, IconNext, IconVolume, IconNote } from './icons';

function fmt(t) {
  if (!t || !isFinite(t)) return '0:00';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---------- Нижняя панель плеера как в VK ----------
export default function PlayerBar() {
  const { track, playing, currentTime, duration, volume } = usePlayer();
  const [likeBusy, setLikeBusy] = useState(false);
  const [liked, setLiked] = useState(false);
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
    <div className="playerbar">
      <div className="playerbar__left">
        <button className="playerbar__btn" onClick={prev} title="Предыдущий"><IconPrev /></button>
        <button className="playerbar__btn playerbar__btn--play" onClick={toggle} title={playing ? 'Пауза' : 'Играть'}>
          {playing ? <IconPause /> : <IconPlay className="playerbar__playicon" />}
        </button>
        <button className="playerbar__btn" onClick={next} title="Следующий"><IconNext /></button>
        <div className="playerbar__cover"><IconNote /></div>
        <div className="playerbar__meta">
          <div className="playerbar__title">{track.title}</div>
          <div className="playerbar__artist">{track.artist}</div>
        </div>
        {track.dbId && (
          <button className={'playerbar__like' + (liked ? ' liked' : '')} onClick={like} title="Мне нравится">
            <IconHeart liked={liked} />
          </button>
        )}
      </div>
      <div className="playerbar__center">
        <span className="playerbar__time">{fmt(currentTime)}</span>
        <div
          className="playerbar__progress"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            seek(((e.clientX - r.left) / r.width) * duration);
          }}
        >
          <div className="playerbar__progress-fill" style={{ width: duration ? `${(currentTime / duration) * 100}%` : '0%' }} />
        </div>
        <span className="playerbar__time">{fmt(duration)}</span>
      </div>
      <div className="playerbar__right">
        <span className="playerbar__vol-icon"><IconVolume /></span>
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
  );
}
