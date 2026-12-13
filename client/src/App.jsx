import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { api, getToken, setToken } from './api';
import { connectSocket, disconnectSocket } from './socket';
import { restoreKeys } from './crypto';

import Header from './components/Header';
import Sidenav from './components/Sidenav';
import MobileNav from './components/MobileNav';
import Login from './pages/Login';
import Register from './pages/Register';
import Feed from './pages/Feed';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import Friends from './pages/Friends';
import Communities from './pages/Communities';
import CommunityPage from './pages/CommunityPage';
import Photos from './pages/Photos';
import Music from './pages/Music';
import Video from './pages/Video';
import Clips from './pages/Clips';
import Notifications from './pages/Notifications';
import SearchPage from './pages/SearchPage';
import Settings from './pages/Settings';
import Bookmarks from './pages/Bookmarks';
import Notes from './pages/Notes';
import Gifts from './pages/Gifts';
import Docs from './pages/Docs';
import Games from './pages/Games';
import VKID from './pages/VKID';
import Admin from './pages/Admin';
import { BannedScreen, DeletedScreen } from './components/AccountGate';
import PlayerBar from './components/PlayerBar';
import SeasonEffects from './components/SeasonEffects';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export default function App() {
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(!!getToken());
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [gate, setGate] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const isVkId = location.pathname.startsWith('/svyazid') || location.pathname.startsWith('/vkid');

  useEffect(() => {
    document.documentElement.dataset.theme = localStorage.getItem('svyaz_theme') || 'light';
  }, []);

  const refresh = useCallback(async () => {
    if (!getToken()) return;
    try {
      const user = await api('/users/me');
      setMe(user);
      setGate(null);
    } catch (e) {
      setMe(null);
      if (e.data?.code === 'banned') setGate({ type: 'banned', data: e.data });
      else if (e.data?.code === 'deleted') setGate({ type: 'deleted' });
      else {
        setToken(null);
      }
    }
  }, []);

  const refreshBadges = useCallback(async () => {
    if (!getToken()) return;
    try {
      const convs = await api('/conversations');
      setUnreadMessages(convs.reduce((s, c) => s + (c.unread || 0), 0));
      const notifs = await api('/notifications');
      setUnreadNotifications(notifs.filter((n) => !n.read).length);
    } catch (e) {}
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  useEffect(() => {
    if (me?.id) restoreKeys(me.id);
  }, [me?.id]);

  useEffect(() => {
    if (!me) return;
    const socket = connectSocket();
    socket.on('notification', () => setUnreadNotifications((n) => n + 1));
    socket.on('conversation:update', () => refreshBadges());
    refreshBadges();
  }, [me]);

  const login = (token, user) => {
    setToken(token);
    setMe(user);
    setGate(null);
    connectSocket();
  };
  const logout = () => {
    setToken(null);
    disconnectSocket();
    setMe(null);
    navigate('/login');
  };

  if (loading) return <div className="empty">Загрузка…</div>;

  if (gate?.type === 'banned') return <BannedScreen ban={gate.data.ban} />;
  if (gate?.type === 'deleted') return <DeletedScreen onRestored={login} />;

  const guarded = (el) => (me ? el : <Navigate to="/login" replace />);

  if (!me) {
    return (
      <AppContext.Provider value={{ me, setMe, login, logout, refresh, unreadMessages, unreadNotifications, refreshBadges }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AppContext.Provider>
    );
  }

  return (
    <AppContext.Provider value={{ me, setMe, login, logout, refresh, unreadMessages, unreadNotifications, refreshBadges }}>
      <SeasonEffects />
      {me && isVkId && (
        <Routes>
          <Route path="/svyazid" element={<VKID />} />
          <Route path="/vkid" element={<Navigate to="/svyazid" replace />} />
          <Route path="*" element={<Navigate to="/svyazid" replace />} />
        </Routes>
      )}
      {me && !isVkId && <Header />}
      {me && !isVkId && (
        <div className="layout">
          <Sidenav />
          <Routes>
            <Route path="/login" element={me ? <Navigate to="/" replace /> : <Login />} />
            <Route path="/register" element={me ? <Navigate to="/" replace /> : <Register />} />
            <Route path="/" element={guarded(<Feed />)} />
            <Route path="/im" element={guarded(<Messages />)} />
            <Route path="/im/:id" element={guarded(<Messages />)} />
            <Route path="/profile/:id" element={guarded(<Profile />)} />
            <Route path="/friends" element={guarded(<Friends />)} />
            <Route path="/friends/:tab" element={guarded(<Friends />)} />
            <Route path="/communities" element={guarded(<Communities />)} />
            <Route path="/community/:id" element={guarded(<CommunityPage />)} />
            <Route path="/photos/:type?/:id?" element={guarded(<Photos />)} />
            <Route path="/music" element={guarded(<Music />)} />
            <Route path="/video" element={guarded(<Video />)} />
            <Route path="/clips" element={guarded(<Clips />)} />
            <Route path="/notifications" element={guarded(<Notifications />)} />
            <Route path="/search" element={guarded(<SearchPage />)} />
            <Route path="/settings" element={guarded(<Settings />)} />
            <Route path="/bookmarks" element={guarded(<Bookmarks />)} />
            <Route path="/notes" element={guarded(<Notes />)} />
            <Route path="/gifts" element={guarded(<Gifts />)} />
            <Route path="/docs" element={guarded(<Docs />)} />
            <Route path="/games" element={guarded(<Games />)} />
            <Route path="/vkid" element={<Navigate to="/svyazid" replace />} />
            <Route path="/admin" element={me.isAdmin || me.isModerator ? <Admin /> : <Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      )}
      {me && !isVkId && <MobileNav />}
      {me && !isVkId && <PlayerBar />}
    </AppContext.Provider>
  );
}
