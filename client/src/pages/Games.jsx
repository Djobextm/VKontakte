import React, { useState } from 'react';

const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const winner = (b) => {
  for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  return b.every(Boolean) ? 'draw' : null;
};
const botMove = (b) => {
  const empty = b.map((v, i) => (v ? null : i)).filter((v) => v !== null);
  for (const i of empty) { const t = [...b]; t[i] = 'O'; if (winner(t) === 'O') return i; }
  for (const i of empty) { const t = [...b]; t[i] = 'X'; if (winner(t) === 'X') return i; }
  if (empty.includes(4)) return 4;
  const corners = [0, 2, 6, 8].filter((i) => empty.includes(i));
  if (corners.length) return corners[Math.floor(Math.random() * corners.length)];
  return empty[Math.floor(Math.random() * empty.length)];
};

export default function Games() {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [score, setScore] = useState({ x: 0, o: 0, d: 0 });
  const w = winner(board);

  const play = (i) => {
    if (board[i] || w) return;
    const next = [...board];
    next[i] = 'X';
    const w1 = winner(next);
    if (!w1) next[botMove(next)] = 'O';
    setBoard(next);
    const w2 = winner(next);
    if (w2 === 'X') setScore((s) => ({ ...s, x: s.x + 1 }));
    else if (w2 === 'O') setScore((s) => ({ ...s, o: s.o + 1 }));
    else if (w2 === 'draw') setScore((s) => ({ ...s, d: s.d + 1 }));
  };

  return (
    <div className="content" style={{ maxWidth: 480 }}>
      <div className="card" style={{ padding: 16, textAlign: 'center' }}>
        <h3 style={{ marginBottom: 4 }}>Крестики-нолики</h3>
        <div className="muted">Вы играете крестиками, ход бота — мгновенный</div>
        <div className="game-board">
          {board.map((v, i) => (
            <button key={i} className="game-cell" onClick={() => play(i)}>{v}</button>
          ))}
        </div>
        <div style={{ fontWeight: 600, minHeight: 22 }}>
          {w === 'X' && '🎉 Вы победили!'}
          {w === 'O' && '🤖 Бот победил'}
          {w === 'draw' && '🤝 Ничья'}
        </div>
        <div className="muted" style={{ marginTop: 6 }}>
          Победы: {score.x} · Поражения: {score.o} · Ничьи: {score.d}
        </div>
        <button className="btn btn--sm" style={{ marginTop: 10 }} onClick={() => setBoard(Array(9).fill(null))}>
          Новая партия
        </button>
      </div>
    </div>
  );
}
