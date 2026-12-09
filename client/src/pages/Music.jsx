import { useEffect, useMemo, useState, useRef } from 'react';
import { api } from '../api';
import { usePlayer, play, useAudioDuration } from '../player';
import { IconHeart, IconPlay, IconPause, IconPlus, IconCheck, IconTrash, IconNote, Equalizer } from '../components/icons';

function fmt(t) {
  if (!t || !isFinite(t)) return '';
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

function coverStyle(id) {
  let h = 0;
  const s = String(id);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
  return { background: GRADS[h % GRADS.length] };
}

function TrackRow({ track, queue, current, playing, onPlay, actions, showDuration = true }) {
  const probed = useAudioDuration(track.url);
  const duration = track.duration || probed;
  const active = current && current.url === track.url;
  return (
    <div className={'track-row' + (active ? ' track-row--active' : '')}>
      <div className="track-row__cover" style={track.cover ? undefined : coverStyle(track.id)}>
        {track.cover ? <img className="track-row__coverimg" src={track.cover} alt="" loading="lazy" /> : <IconNote />}
      </div>
      <button
        className={'track-row__play' + (active && playing ? ' track-play--active' : '')}
        onClick={() => onPlay(track)}
        title={active && playing ? 'Пауза' : 'Слушать'}
      >
        {active && playing ? <IconPause /> : <IconPlay className="track-row__playicon" />}
      </button>
      <div className="track-row__meta">
        <div className="track-row__title">
          {active && playing && <Equalizer className="track-row__eq" />}
          {track.title}
        </div>
        <div className="track-row__artist">{track.artist}</div>
      </div>
      <div className="track-row__actions">
        {actions && actions(track)}
      </div>
      {showDuration && <div className="track-row__dur">{fmt(duration)}</div>}
    </div>
  );
}

// ---------- Музыка как в VK ----------
export default function Music() {
  const { track: current, playing } = usePlayer();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [audios, setAudios] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scResults, setScResults] = useState([]);
  const [scLoading, setScLoading] = useState(false);
  const [scError, setScError] = useState('');
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [a, c] = await Promise.all([api('/api/audios'), api('/api/audios/catalog')]);
      setAudios(a);
      setCatalog(c);
    } catch (e) {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (tab !== 'sc') return undefined;
    const query = q.trim();
    if (!query) {
      setScResults([]);
      setScError('');
      return undefined;
    }
    setScLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await api(`/api/music/soundcloud/search?q=${encodeURIComponent(query)}&limit=30`);
        setScResults((data.items || []).map((t) => ({ ...t, sc: true })));
        setScError('');
      } catch (e) {
        setScResults([]);
        setScError(e.message || 'Не удалось выполнить поиск');
      }
      setScLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [tab, q]);

  const onPlay = (t, queue) => {
    play({ ...t, id: t.id, url: t.url, dbId: t.catalog || t.sc ? null : t.id }, queue);
  };

  const like = async (id) => {
    try {
      await api(`/api/audios/${id}/like`, { method: 'POST' });
      load();
    } catch (e) {}
  };

  const addToMine = async (t) => {
    try {
      await api('/api/audios/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: t.title, artist: t.artist, url: t.url, genre: t.genre || (t.sc ? 'SoundCloud' : ''), duration: t.duration || 0 }),
      });
      load();
    } catch (e) {}
  };

  const remove = async (id) => {
    try {
      await api(`/api/audios/${id}`, { method: 'DELETE' });
      load();
    } catch (e) {}
  };

  const upload = async (e) => {
    const file = fileRef.current && fileRef.current.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('audio', file);
    fd.append('title', file.name.replace(/\.[^.]+$/, ''));
    try {
      await api('/api/audios', { method: 'POST', body: fd });
      if (fileRef.current) fileRef.current.value = '';
      load();
    } catch (err) {}
    setUploading(false);
  };

  const mine = audios.filter((a) => a.mine);
  const liked = audios.filter((a) => a.liked);
  const ql = q.trim().toLowerCase();
  const filter = (list) =>
    ql ? list.filter((t) => (t.title || '').toLowerCase().includes(ql) || (t.artist || '').toLowerCase().includes(ql)) : list;

  const shown = tab === 'all' ? filter(catalog) : tab === 'mine' ? filter(mine) : tab === 'sc' ? scResults : filter(liked);
  const shownQueue = shown.map((t) => ({ ...t, id: t.id, url: t.url, dbId: t.catalog || t.sc ? null : t.id }));

  return (
    <div className="music-page">
      <div className="music-page__head">
        <h2>Музыка</h2>
        <input
          className="music-search"
          placeholder="Поиск музыки"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="music-tabs">
        <button className={tab === 'mine' ? 'active' : ''} onClick={() => setTab('mine')}>Моя музыка</button>
        <button className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>Каталог</button>
        <button className={tab === 'sc' ? 'active' : ''} onClick={() => setTab('sc')}>SoundCloud</button>
        <button className={tab === 'liked' ? 'active' : ''} onClick={() => setTab('liked')}>Понравившиеся</button>
        <label className="music-upload-btn">
          {uploading ? 'Загрузка…' : 'Добавить музыку'}
          <input ref={fileRef} type="file" accept="audio/*" hidden onChange={upload} />
        </label>
      </div>
      {loading ? (
        <div className="empty">Загрузка…</div>
      ) : tab === 'sc' ? (
        scLoading ? (
          <div className="empty">Поиск в SoundCloud…</div>
        ) : scError ? (
          <div className="empty">{scError}</div>
        ) : shown.length === 0 ? (
          <div className="empty">Введите запрос, чтобы найти треки в SoundCloud.</div>
        ) : (
          <div className="music-list">
            {shown.map((t) => (
              <TrackRow
                key={t.id}
                track={t}
                queue={shownQueue}
                current={current}
                playing={playing}
                onPlay={(tr) => onPlay(tr, shownQueue)}
                actions={(tr) => (
                  <button className="track-act" title="Добавить себе" onClick={() => addToMine(tr)}><IconPlus /></button>
                )}
              />
            ))}
          </div>
        )
      ) : shown.length === 0 ? (
        <div className="empty">
          {tab === 'mine' ? 'В вашей музыке пока пусто. Добавьте треки из каталога.' : 'Ничего не найдено.'}
        </div>
      ) : (
        <div className="music-list">
          {shown.map((t) => (
            <TrackRow
              key={t.id}
              track={t}
              queue={shownQueue}
              current={current}
              playing={playing}
              onPlay={(tr) => onPlay(tr, shownQueue)}
              actions={(tr) => (
                <>
                  {!tr.catalog && (
                    <button
                      className={'track-act' + (tr.liked ? ' track-act--liked' : '')}
                      title="Мне нравится"
                      onClick={() => like(tr.id)}
                    >
                      <IconHeart liked={tr.liked} />
                    </button>
                  )}
                  {tr.catalog && !tr.addedInMine && (
                    <button className="track-act" title="Добавить себе" onClick={() => addToMine(tr)}><IconPlus /></button>
                  )}
                  {tr.catalog && tr.addedInMine && <span className="track-act track-act--added" title="У вас в музыке"><IconCheck /></span>}
                  {!tr.catalog && tr.mine && (
                    <button className="track-act" title="Удалить" onClick={() => remove(tr.id)}><IconTrash /></button>
                  )}
                </>
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
