import { useEffect, useState, useRef, useMemo } from 'react';
import { api } from '../api';
import { usePlayer, play, useAudioDuration } from '../player';
import { IconHeart, IconPlay, IconPause, IconPlus, IconTrash, IconNote, Equalizer } from '../components/icons';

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
  const [tab, setTab] = useState(null); // null — вся музыка, 'mine', 'liked'
  const [q, setQ] = useState('');
  const [audios, setAudios] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setAudios(await api('/audios'));
    } catch (e) {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (tab) return undefined;
    const query = q.trim();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const data = query
          ? await api(`/music/search?q=${encodeURIComponent(query)}&limit=30`)
          : await api('/music/charts?limit=30');
        setResults((data.items || []).map((t) => ({ ...t, dbId: null })));
        setError('');
      } catch (e) {
        setResults([]);
        setError(e.message || 'Не удалось загрузить музыку');
      }
      setSearching(false);
    }, query ? 400 : 0);
    return () => clearTimeout(timer);
  }, [tab, q]);

  const onPlay = (t, queue) => {
    play({ ...t, id: t.id, url: t.url, dbId: t.dbId != null ? t.dbId : null }, queue);
  };

  const like = async (t) => {
    try {
      if (t.dbId != null) {
        await api(`/audios/${t.dbId}/like`, { method: 'POST' });
      } else {
        await api('/audios/like-url', {
          method: 'POST',
          body: { title: t.title, artist: t.artist, url: t.url, duration: t.duration || 0, cover: t.cover || '' },
        });
      }
      load();
    } catch (e) {}
  };

  const addToMine = async (t) => {
    try {
      await api('/audios/add', {
        method: 'POST',
        body: { title: t.title, artist: t.artist, url: t.url, duration: t.duration || 0, cover: t.cover || '' },
      });
      load();
    } catch (e) {}
  };

  const remove = async (id) => {
    try {
      await api(`/audios/${id}`, { method: 'DELETE' });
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
      await api('/audios', { method: 'POST', body: fd });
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

  const shown = tab === 'mine' ? filter(mine) : tab === 'liked' ? filter(liked) : results;
  const shownQueue = shown.map((t) => ({ ...t, dbId: t.dbId != null ? t.dbId : null }));

  // Панорама как в YouTube Music: 6 треков в колонке, свайп/стрелки — следующая колонка
  const columns = useMemo(() => {
    const cols = [];
    for (let i = 0; i < shownQueue.length; i += 6) cols.push(shownQueue.slice(i, i + 6));
    return cols;
  }, [shownQueue]);
  const carouselRef = useRef(null);
  const scrollCarousel = (dir) => {
    const el = carouselRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
  };

  const trackActions = (tr) => (
    <>
      <button
        className={'track-act' + (tr.liked ? ' track-act--liked' : '')}
        title="Мне нравится"
        onClick={() => like(tr)}
      >
        <IconHeart liked={tr.liked} />
      </button>
      {tr.dbId != null ? (
        tr.mine && (
          <button className="track-act" title="Удалить" onClick={() => remove(tr.id)}><IconTrash /></button>
        )
      ) : (
        <button className="track-act" title="Добавить себе" onClick={() => addToMine(tr)}><IconPlus /></button>
      )}
    </>
  );

  return (
    <div className="music-page">
      <div className="music-page__head">
        <div>
          <h2>Музыка</h2>
          <div className="music-page__count">{shown.length} {shown.length % 10 === 1 && shown.length % 100 !== 11 ? 'трек' : shown.length % 10 >= 2 && shown.length % 10 <= 4 && (shown.length % 100 < 10 || shown.length % 100 >= 20) ? 'трека' : 'треков'}</div>
        </div>
        <div className="music-search-wrap">
          <svg className="music-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2" />
            <path d="M15.5 15.5L20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            className="music-search"
            placeholder="Поиск музыки"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>
      <div className="music-tabs">
        <button className={tab === 'mine' ? 'active' : ''} onClick={() => setTab(tab === 'mine' ? null : 'mine')}>
          Моя музыка
        </button>
        <button className={tab === 'liked' ? 'active' : ''} onClick={() => setTab(tab === 'liked' ? null : 'liked')}>
          Понравившиеся
        </button>
        <label className="music-upload-btn">
          {uploading ? 'Загрузка…' : 'Добавить музыку'}
          <input ref={fileRef} type="file" accept="audio/*" hidden onChange={upload} />
        </label>
      </div>
      {loading || (searching && !tab) ? (
        <div className="empty">Загрузка…</div>
      ) : error && !tab ? (
        <div className="empty">{error}</div>
      ) : shown.length === 0 ? (
        <div className="empty">
          {tab === 'mine'
            ? 'В вашей музыке пока пусто. Найдите треки через поиск и добавьте их.'
            : tab === 'liked'
            ? 'Понравившихся треков пока нет.'
            : 'Ничего не найдено.'}
        </div>
      ) : tab ? (
        <div className="music-list">
          {shown.map((t) => (
            <TrackRow
              key={t.id}
              track={t}
              queue={shownQueue}
              current={current}
              playing={playing}
              onPlay={(tr) => onPlay(tr, shownQueue)}
              actions={trackActions}
            />
          ))}
        </div>
      ) : (
        <div className="music-carousel-wrap">
          <button className="music-carousel-arrow music-carousel-arrow--left" onClick={() => scrollCarousel(-1)} aria-label="Назад">
            ‹
          </button>
          <div className="music-carousel" ref={carouselRef}>
            {columns.map((col, ci) => (
              <div className="music-carousel__col" key={ci}>
                {col.map((t) => (
                  <TrackRow
                    key={t.id}
                    track={t}
                    queue={shownQueue}
                    current={current}
                    playing={playing}
                    onPlay={(tr) => onPlay(tr, shownQueue)}
                    actions={trackActions}
                  />
                ))}
              </div>
            ))}
          </div>
          <button className="music-carousel-arrow music-carousel-arrow--right" onClick={() => scrollCarousel(1)} aria-label="Вперёд">
            ›
          </button>
        </div>
      )}
    </div>
  );
}
