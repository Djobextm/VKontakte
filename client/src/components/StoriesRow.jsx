import React, { useEffect, useState } from 'react';
import { api } from '../api';
import Avatar from './Avatar';

export default function StoriesRow() {
  const [stories, setStories] = useState([]);
  const [viewing, setViewing] = useState(null);

  useEffect(() => {
    api('/stories').then(setStories).catch(() => {});
  }, []);

  if (stories.length === 0) return null;

  return (
    <>
      <div className="card" style={{ padding: 12 }}>
        <div className="card__header" style={{ padding: '0 4px 8px' }}>Истории</div>
        <div className="stories-row">
          {stories.map((group) => (
            <div key={group.user.id} className="story-thumb" onClick={() => setViewing(group)}>
              {group.items[0].type === 'video' ? (
                <video src={group.items[0].url} muted />
              ) : (
                <img src={group.items[0].url} alt="" />
              )}
              <div style={{ position: 'absolute', left: 6, bottom: 6, display: 'flex', alignItems: 'center', gap: 4, color: '#fff', fontSize: 11, textShadow: '0 1px 2px #000' }}>
                <Avatar user={group.user} size={22} />
                {group.user.firstName}
              </div>
            </div>
          ))}
        </div>
      </div>
      {viewing && (
        <div className="story-viewer" onClick={() => setViewing(null)}>
          <button className="story-viewer__close" onClick={() => setViewing(null)}>×</button>
          {viewing.items.map((s, i) =>
            s.type === 'video' ? (
              <video key={i} src={s.url} controls autoPlay style={{ display: i === 0 ? 'block' : 'none' }} />
            ) : (
              <img key={i} src={s.url} alt="" style={{ display: i === 0 ? 'block' : 'none' }} />
            )
          )}
        </div>
      )}
    </>
  );
}
