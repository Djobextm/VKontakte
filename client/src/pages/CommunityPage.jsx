import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, timeAgo } from '../api';
import { useApp } from '../App';
import Avatar from '../components/Avatar';
import Composer from '../components/Composer';
import PostCard from '../components/PostCard';
import Verified from '../components/Verified';
import { IconCalendar, IconPin, IconBack } from '../components/icons';

const typeLabel = { group: 'Группа', page: 'Публичная страница', event: 'Событие' };

export default function CommunityPage() {
  const { id } = useParams();
  const { me } = useApp();
  const [community, setCommunity] = useState(null);
  const [posts, setPosts] = useState([]);
  const [tab, setTab] = useState('wall');
  const [members, setMembers] = useState([]);
  const [topics, setTopics] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeTopic, setActiveTopic] = useState(null);
  const [topicMsg, setTopicMsg] = useState('');
  const [newTopic, setNewTopic] = useState({ title: '', text: '' });
  const [newProduct, setNewProduct] = useState({ name: '', price: '', description: '' });
  const [editForm, setEditForm] = useState(null);

  const load = async () => {
    const c = await api(`/communities/${id}`);
    setCommunity(c);
    setPosts(await api(`/wall/community/${id}`));
    setMembers(await api(`/communities/${id}/members`));
    setTopics(await api(`/communities/${id}/topics`));
    setProducts(await api(`/communities/${id}/products`));
  };

  useEffect(() => { load().catch(console.error); }, [id]);

  if (!community) return <div className="content empty">Загрузка…</div>;

  const isAdmin = community.myRole === 'admin';
  const isModer = ['admin', 'moderator'].includes(community.myRole);
  const isEvent = community.type === 'event';

  const join = async () => { await api(`/communities/${id}/join`); load(); };
  const leave = async () => { await api(`/communities/${id}/leave`); load(); };
  const setEventStatus = async (status) => {
    await api(`/communities/${id}/event-status`, { method: 'POST', body: { status } });
    load();
  };
  const setRole = async (userId, role) => {
    await api(`/communities/${id}/members/${userId}/role`, { method: 'POST', body: { role } });
    load();
  };
  const removeMember = async (userId) => {
    if (!confirm('Исключить участника?')) return;
    await api(`/communities/${id}/members/${userId}/remove`, { method: 'POST' });
    load();
  };
  const createTopic = async (e) => {
    e.preventDefault();
    await api(`/communities/${id}/topics`, { method: 'POST', body: newTopic });
    setNewTopic({ title: '', text: '' });
    setTopics(await api(`/communities/${id}/topics`));
  };
  const openTopic = async (tid) => setActiveTopic(await api(`/topics/${tid}`));
  const sendTopicMsg = async () => {
    if (!topicMsg.trim() || !activeTopic) return;
    await api(`/topics/${activeTopic.id}/messages`, { method: 'POST', body: { text: topicMsg } });
    setTopicMsg('');
    setActiveTopic(await api(`/topics/${activeTopic.id}`));
  };
  const deleteTopic = async (tid) => {
    if (!confirm('Удалить тему?')) return;
    await api(`/topics/${tid}`, { method: 'DELETE' });
    setActiveTopic(null);
    setTopics(await api(`/communities/${id}/topics`));
  };
  const addProduct = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(newProduct).forEach(([k, v]) => fd.append(k, v));
    const photo = e.target.elements.photo.files[0];
    if (photo) fd.append('photo', photo);
    await fetch(`/api/communities/${id}/products`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('svyaz_token')}` },
      body: fd,
    });
    setNewProduct({ name: '', price: '', description: '' });
    setProducts(await api(`/communities/${id}/products`));
  };
  const deleteProduct = async (pid) => {
    await api(`/products/${pid}`, { method: 'DELETE' });
    setProducts(await api(`/communities/${id}/products`));
  };
  const saveEdit = async (e) => {
    e.preventDefault();
    await api(`/communities/${id}`, { method: 'PUT', body: editForm });
    setEditForm(null);
    load();
  };

  return (
    <div className="content">
      <div className="profile-cover">
        <div className="profile-cover__top" />
        <div className="profile-cover__info">
          <Avatar user={{ avatar: community.avatar, fullName: community.name }} size={112} isCommunity />
          <div style={{ flex: 1, paddingBottom: 8 }}>
            <div className="profile-name">{community.name}</div>
            <div className="muted">{typeLabel[community.type]} · {community.membersCount} участников</div>
            {community.description && <div style={{ marginTop: 4 }}>{community.description}</div>}
            {isEvent && community.eventDate && (
              <div className="event-meta"><IconCalendar size={13} /> {community.eventDate}{community.eventPlace ? [<span key="s"> · </span>, <IconPin key="p" size={12} />, ` ${community.eventPlace}`] : ''}</div>
            )}
            {isEvent && community.myEventStatus && (
              <div className="muted" style={{ fontSize: 13 }}>
                Ваш ответ: {community.myEventStatus === 'going' ? '✅ пойду' : '❌ не пойду'}
              </div>
            )}
            {community.myRole && <span className="badge-role" style={{ display: 'inline-block', marginTop: 4 }}>{isAdmin ? 'администратор' : community.myRole === 'moderator' ? 'модератор' : 'участник'}</span>}
          </div>
          <div style={{ paddingBottom: 12, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
            {community.isMember ? (
              <button className="btn btn--secondary" onClick={leave}>Вы участник · выйти</button>
            ) : (
              <button className="btn" onClick={join}>Подписаться</button>
            )}
            {isEvent && community.isMember && (
              <div className="event-status">
                <button className="btn btn--sm" onClick={() => setEventStatus('going')}>Пойду</button>
                <button className="btn btn--secondary btn--sm" onClick={() => setEventStatus('not_going')}>Не пойду</button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab${tab === 'wall' ? ' active' : ''}`} onClick={() => setTab('wall')}>Стена</button>
        <button className={`tab${tab === 'discussions' ? ' active' : ''}`} onClick={() => { setTab('discussions'); setActiveTopic(null); }}>Обсуждения</button>
        <button className={`tab${tab === 'products' ? ' active' : ''}`} onClick={() => setTab('products')}>Товары</button>
        <button className={`tab${tab === 'members' ? ' active' : ''}`} onClick={() => setTab('members')}>Участники</button>
        {isAdmin && <button className={`tab${tab === 'manage' ? ' active' : ''}`} onClick={() => { setTab('manage'); setEditForm({ name: community.name, description: community.description || '', eventDate: community.eventDate || '', eventPlace: community.eventPlace || '' }); }}>Управление</button>}
      </div>

      {tab === 'wall' && (
        <>
          {community.isMember && (
            <Composer
              onPost={(p) => setPosts((prev) => [p, ...prev])}
              ownerId={community.id}
              ownerType="community"
              placeholder={`Написать в «${community.name}»…`}
            />
          )}
          {posts.map((p) => <PostCard key={p.id} post={p} onChanged={load} />)}
          {posts.length === 0 && <div className="card empty">В сообществе пока нет записей</div>}
        </>
      )}

      {tab === 'discussions' && (
        <div className="card">
          <div className="card__header">Обсуждения <span className="muted">{topics.length}</span></div>
          {activeTopic ? (
            <div style={{ padding: '0 16px 14px' }}>
              <div className="row">
                <button className="btn btn--secondary btn--sm" onClick={() => setActiveTopic(null)}><IconBack size={14} /> Все темы</button>
                {(isAdmin || activeTopic.authorId === me.id) && (
                  <button className="btn btn--secondary btn--sm" onClick={() => deleteTopic(activeTopic.id)}>Удалить тему</button>
                )}
              </div>
              <h3 style={{ margin: '10px 0 4px' }}>{activeTopic.title}</h3>
              {activeTopic.text && <div style={{ marginBottom: 10 }}>{activeTopic.text}</div>}
              {(activeTopic.messages || []).map((m) => (
                <div className="row" key={m.id} style={{ alignItems: 'flex-start', marginBottom: 10 }}>
                  <Avatar user={m.author} size={32} />
                  <div>
                    <Link to={`/profile/${m.author.id}`} style={{ fontWeight: 600, color: 'var(--text)' }}>{m.author.fullName}{m.author.verified && <Verified size={14} />}</Link>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
                    <span className="muted" style={{ fontSize: 12 }}>{timeAgo(m.createdAt)}</span>
                  </div>
                </div>
              ))}
              {community.isMember && (
                <div className="row">
                  <input
                    style={{ flex: 1, border: '1px solid var(--divider)', borderRadius: 8, padding: '8px 12px', background: 'var(--card)', color: 'var(--text)' }}
                    placeholder="Написать в обсуждение…"
                    value={topicMsg}
                    onChange={(e) => setTopicMsg(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), sendTopicMsg())}
                  />
                  <button className="btn btn--sm" onClick={sendTopicMsg}>Отправить</button>
                </div>
              )}
            </div>
          ) : (
            <>
              {topics.map((t) => (
                <div className="row" key={t.id} style={{ padding: '10px 16px', borderBottom: '1px solid var(--divider)' }}>
                  <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => openTopic(t.id)}>
                    <div style={{ fontWeight: 600 }}>{t.title}</div>
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      {t.author?.fullName} · {t.messagesCount} сообщений
                    </div>
                  </div>
                </div>
              ))}
              {topics.length === 0 && <div className="card__body muted">Обсуждений пока нет</div>}
              {community.isMember && (
                <form className="card__body form" onSubmit={createTopic} style={{ borderTop: '1px solid var(--divider)', paddingTop: 10 }}>
                  <input placeholder="Название темы" value={newTopic.title} onChange={(e) => setNewTopic({ ...newTopic, title: e.target.value })} required />
                  <textarea placeholder="Первое сообщение (необязательно)" rows={2} value={newTopic.text} onChange={(e) => setNewTopic({ ...newTopic, text: e.target.value })} />
                  <button className="btn btn--sm">Создать тему</button>
                </form>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'products' && (
        <div className="card">
          <div className="card__header">Товары <span className="muted">{products.length}</span></div>
          {products.map((p) => (
            <div className="row" key={p.id} style={{ padding: '10px 16px', borderBottom: '1px solid var(--divider)' }}>
              {p.photo && <img src={p.photo} alt="" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8 }} />}
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                {p.description && <div className="muted" style={{ fontSize: 13 }}>{p.description}</div>}
              </div>
              <strong>{p.price} ₽</strong>
              {isModer && <button className="btn btn--secondary btn--sm" onClick={() => deleteProduct(p.id)}>Удалить</button>}
            </div>
          ))}
          {products.length === 0 && <div className="card__body muted">Товаров пока нет</div>}
          {isModer && (
            <form className="card__body form" onSubmit={addProduct} style={{ borderTop: '1px solid var(--divider)', paddingTop: 10 }}>
              <input placeholder="Название товара" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} required />
              <input placeholder="Цена, ₽" type="number" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} />
              <textarea placeholder="Описание" rows={2} value={newProduct.description} onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })} />
              <label className="upload-btn">Фото: <input type="file" name="photo" accept="image/*" /></label>
              <button className="btn btn--sm">Добавить товар</button>
            </form>
          )}
        </div>
      )}

      {tab === 'members' && (
        <div className="card">
          <div className="card__header">Участники <span className="muted">{members.length}</span></div>
          {members.map((m) => (
            <div className="member-row" key={m.id}>
              <Link to={`/profile/${m.id}`}><Avatar user={m} size={44} online={m.isOnline} /></Link>
              <div style={{ flex: 1 }}>
                <Link to={`/profile/${m.id}`} style={{ color: 'var(--text)', fontWeight: 600 }}>{m.fullName}{m.verified && <Verified size={14} />}</Link>
                <div className="muted" style={{ fontSize: 12.5 }}>
                  {m.role === 'admin' ? 'администратор' : m.role === 'moderator' ? 'модератор' : 'участник'}
                  {m.eventStatus === 'going' ? ' · ✅ пойдёт' : m.eventStatus === 'not_going' ? ' · ❌ не пойдёт' : ''}
                </div>
              </div>
              {isAdmin && m.id !== community.ownerId && (
                <>
                  <select
                    value={m.role}
                    onChange={(e) => setRole(m.id, e.target.value)}
                    style={{ padding: '5px 8px', borderRadius: 8, border: '1px solid var(--divider)', background: 'var(--card)', color: 'var(--text)' }}
                  >
                    <option value="member">участник</option>
                    <option value="moderator">модератор</option>
                    <option value="admin">администратор</option>
                  </select>
                  <button className="btn btn--secondary btn--sm" onClick={() => removeMember(m.id)}>Исключить</button>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'manage' && isAdmin && editForm && (
        <div className="card">
          <div className="card__header">Управление сообществом</div>
          <form className="card__body form" onSubmit={saveEdit}>
            <input placeholder="Название" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
            <textarea placeholder="Описание" rows={3} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
            {isEvent && (
              <>
                <input placeholder="Дата события (напр. 01.01.2030)" value={editForm.eventDate} onChange={(e) => setEditForm({ ...editForm, eventDate: e.target.value })} />
                <input placeholder="Место события" value={editForm.eventPlace} onChange={(e) => setEditForm({ ...editForm, eventPlace: e.target.value })} />
              </>
            )}
            <button className="btn">Сохранить</button>
          </form>
        </div>
      )}
    </div>
  );
}
