import React from 'react';

export default function Avatar({ user, size = 40, online = false, isCommunity = false }) {
  const style = { width: size, height: size, borderRadius: isCommunity ? Math.max(6, size / 5) : '50%' };
  const initials = user?.fullName
    ? user.fullName.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
    : '?';
  return (
    <div className={online ? 'online-dot' : ''} style={{ flexShrink: 0 }}>
      {user?.avatar ? (
        <img className="avatar" src={user.avatar} alt={user.fullName || ''} style={style} />
      ) : (
        <div className="avatar avatar--placeholder" style={{ ...style, fontSize: size * 0.38 }}>
          {isCommunity && !initials ? 'С' : initials}
        </div>
      )}
    </div>
  );
}
