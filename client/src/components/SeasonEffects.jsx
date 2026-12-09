import { useEffect, useMemo, useState } from 'react';

const rand = (a, b) => a + Math.random() * (b - a);

const LEAF_COLORS = ['#e5b32e', '#d9542f', '#679a3d', '#e58a2e'];

function Snowflake({ size, opacity }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ opacity }}>
      <g stroke="#cfe6ff" strokeWidth="1.6" strokeLinecap="round">
        <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" />
        <path d="M12 2l-2 2.4M12 2l2 2.4M12 22l-2-2.4M12 22l2-2.4M2 12l2.4-2M2 12l2.4 2M22 12l-2.4-2M22 12l-2.4 2" />
      </g>
    </svg>
  );
}

function Leaf({ size, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M12 2C6 7 4 12 5.5 17.5C7 20 9.5 21.5 12 22C14.5 21.5 17 20 18.5 17.5C20 12 18 7 12 2Z" fill={color} opacity="0.85" />
      <path d="M12 4C12 10 12 15 12 20" stroke="rgba(0,0,0,0.25)" strokeWidth="0.8" fill="none" />
    </svg>
  );
}

function Icicles() {
  const paths = [];
  for (let x = 0; x < 100; x += 2.2) {
    const h = 10 + ((Math.round(x * 7) % 19));
    paths.push(<path key={x} d={`M${x} 0 L${x + 1.1} 0 L${x + 0.55} ${h} Z`} fill="rgba(168,214,255,0.8)" />);
    if (x % 6.6 === 0) {
      paths.push(<path key={'w' + x} d={`M${x + 0.35} 0 L${x + 0.75} 0 L${x + 0.55} ${h * 0.5} Z`} fill="rgba(230,245,255,0.9)" />);
    }
  }
  return (
    <svg className="fx-icicles" viewBox="0 0 100 34" preserveAspectRatio="none">
      {paths}
    </svg>
  );
}

function Drop({ size = 7 }) {
  return (
    <svg width={size} height={size * 1.4} viewBox="0 0 10 14">
      <path d="M5 0C5 0 10 6.5 10 9.5C10 12 7.8 14 5 14C2.2 14 0 12 0 9.5C0 6.5 5 0 5 0Z" fill="rgba(120,190,250,0.85)" />
    </svg>
  );
}

// ---------- Сезонные фоновые эффекты (авто по времени года) ----------
export default function SeasonEffects() {
  const [season, setSeason] = useState(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/theme').then((r) => r.json()).then((t) => { if (alive) setSeason(t.season); }).catch(() => {});
    const iv = setInterval(() => {
      fetch('/api/theme').then((r) => r.json()).then((t) => { if (alive) setSeason(t.season); }).catch(() => {});
    }, 5 * 60 * 1000);
    return () => { alive = false; clearInterval(iv); };
  }, []);

  const particles = useMemo(() => {
    if (!season) return [];
    const list = [];
    if (season === 'winter') {
      for (let i = 0; i < 36; i++) {
        list.push({
          key: 's' + i, type: 'snow',
          left: rand(0, 100), size: rand(8, 18), opacity: rand(0.4, 0.9),
          dur: rand(9, 20), delay: rand(-20, 0), swayDur: rand(2.4, 4.5),
        });
      }
    } else if (season === 'summer') {
      for (let i = 0; i < 46; i++) {
        list.push({
          key: 'r' + i, type: 'rain',
          left: rand(0, 100), size: rand(12, 24), opacity: rand(0.2, 0.45),
          dur: rand(0.55, 1.15), delay: rand(-2, 0), swayDur: 0,
        });
      }
    } else if (season === 'autumn') {
      for (let i = 0; i < 24; i++) {
        list.push({
          key: 'l' + i, type: 'leaf',
          left: rand(0, 100), size: rand(12, 22), opacity: rand(0.6, 0.95),
          color: LEAF_COLORS[i % LEAF_COLORS.length],
          dur: rand(8, 16), delay: rand(-16, 0), swayDur: rand(1.8, 3.6),
        });
      }
    } else if (season === 'spring') {
      for (let i = 0; i < 14; i++) {
        list.push({
          key: 'd' + i, type: 'drop',
          left: rand(0, 100), size: rand(5, 8), opacity: 0.9,
          dur: rand(2.2, 3.6), delay: rand(-4, 0), swayDur: 0,
        });
      }
    }
    return list;
  }, [season]);

  if (!season || season === 'none') return null;

  return (
    <div className={`season-fx season-fx--${season}`} aria-hidden="true">
      {season === 'spring' && <Icicles />}
      {particles.map((p) => (
        <div
          key={p.key}
          className="fx-fall"
          style={{ left: p.left + '%', animationDuration: p.dur + 's', animationDelay: p.delay + 's' }}
        >
          <div className="fx-sway" style={p.swayDur ? { animationDuration: p.swayDur + 's' } : undefined}>
            {p.type === 'snow' && <Snowflake size={p.size} opacity={p.opacity} />}
            {p.type === 'leaf' && <Leaf size={p.size} color={p.color} />}
            {p.type === 'rain' && (
              <div className="fx-raindrop" style={{ height: p.size, opacity: p.opacity }} />
            )}
            {p.type === 'drop' && <Drop size={p.size} />}
          </div>
        </div>
      ))}
    </div>
  );
}
