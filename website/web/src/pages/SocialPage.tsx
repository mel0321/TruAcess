import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Header } from '../components/Header';
import { IconCamera, IconHeart, IconMessageCircle } from '../components/Icons';
import { SocialPostViewer } from '../components/SocialPostViewer';
import { isSocialVideo, type SocialMediaItem } from '../utils/socialMedia';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

type SocialUser = {
  id: number;
  full_name: string;
  profile_picture?: string | null;
  bio?: string;
  is_demo?: boolean;
  follower_count?: number;
  following?: boolean;
  follow_requested?: boolean;
};

type FollowRequest = {
  id: number;
  user_id: number;
  full_name: string;
  profile_picture?: string | null;
  created_at: string;
};

type SocialPost = {
  id: number;
  user_id: number;
  author_name: string;
  author_avatar?: string | null;
  location?: string;
  place_name?: string;
  caption?: string;
  hashtags: string[];
  privacy: 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE';
  is_demo?: boolean;
  photos: SocialMediaItem[];
  like_count: number;
  comment_count: number;
  liked: boolean;
};

type RelationshipResponse = { followers: SocialUser[]; following: SocialUser[] };

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function safeExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function normalizeHashtag(value: string) {
  return value.trim().replace(/^#+/, '').toLocaleLowerCase();
}

export function SocialPage() {
  const { user, updateUserProfile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [followers, setFollowers] = useState<SocialUser[]>([]);
  const [following, setFollowing] = useState<SocialUser[]>([]);
  const [suggestions, setSuggestions] = useState<SocialUser[]>([]);
  const [followRequests, setFollowRequests] = useState<FollowRequest[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<SocialUser[]>([]);
  const [myPostCount, setMyPostCount] = useState(0);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [privacy, setPrivacy] = useState<SocialPost['privacy']>('PUBLIC');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [message, setMessage] = useState('');
  const [viewer, setViewer] = useState<{ post: SocialPost; mediaIndex: number } | null>(null);
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'posts' | 'trips'>('posts');
  const [bio, setBio] = useState(user?.profile?.bio || '');
  const [socialLinks, setSocialLinks] = useState((user?.profile?.socialLinks || []).join('\n'));
  const [relationshipList, setRelationshipList] = useState<'followers' | 'following' | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const currentUserId = user?.id;
  const selectedHashtag = normalizeHashtag(searchParams.get('hashtag') || '') || null;

  const filterByHashtag = (hashtag: string | null) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (hashtag) next.set('hashtag', normalizeHashtag(hashtag));
      else next.delete('hashtag');
      return next;
    });
  };

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get<{ posts: SocialPost[] }>('/social/posts', { params: { limit: 30 } });
      setPosts(response.data.posts);
    } catch (error) {
      console.error('Erro ao carregar publicações:', error);
      setMessage('Não foi possível carregar as publicações.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCommunity = useCallback(async () => {
    const userId = currentUserId;
    if (!userId) return;
    try {
      const [relationshipResponse, suggestionsResponse, blockedResponse, profileResponse, requestsResponse] = await Promise.all([
        api.get<RelationshipResponse>(`/social/users/${userId}/relationships`),
        api.get<{ users: SocialUser[] }>('/social/users', { params: { limit: 8 } }),
        api.get<{ users: SocialUser[] }>(`/social/users/${userId}/blocked`),
        api.get<{ user: { post_count: number } }>(`/social/users/${userId}`),
        api.get<{ requests: FollowRequest[] }>(`/social/users/${userId}/follow-requests`),
      ]);
      setFollowers(relationshipResponse.data.followers);
      setFollowing(relationshipResponse.data.following);
      setSuggestions(suggestionsResponse.data.users);
      setBlockedUsers(blockedResponse.data.users);
      setMyPostCount(profileResponse.data.user.post_count);
      setFollowRequests(requestsResponse.data.requests);
    } catch (error) {
      console.error('Erro ao carregar dados da comunidade:', error);
      setMessage('Não foi possível carregar os dados de perfis e seguidores.');
    }
  }, [currentUserId]);

  const loadFollowRequests = useCallback(async () => {
    if (!currentUserId) return;
    try {
      const response = await api.get<{ requests: FollowRequest[] }>(`/social/users/${currentUserId}/follow-requests`);
      setFollowRequests(response.data.requests);
    } catch (error) {
      console.error('Erro ao verificar solicitações para seguir:', error);
      setMessage('Não foi possível atualizar suas notificações.');
    }
  }, [currentUserId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadPosts(), 0);
    return () => window.clearTimeout(timer);
  }, [loadPosts]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadCommunity(), 0);
    return () => window.clearTimeout(timer);
  }, [loadCommunity]);

  useEffect(() => {
    if (!currentUserId) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadFollowRequests();
    }, 20000);
    return () => window.clearInterval(timer);
  }, [currentUserId, loadFollowRequests]);

  useEffect(() => () => previews.forEach((preview) => URL.revokeObjectURL(preview)), [previews]);

  const chooseFiles = (files: FileList | null) => {
    previews.forEach((preview) => URL.revokeObjectURL(preview));
    const selected = Array.from(files || []);
    const next = selected.slice(0, 10);
    setSelectedFiles(next);
    setPreviews(next.map((file) => URL.createObjectURL(file)));
    setMessage(selected.length > 10 ? 'Você pode publicar até 10 fotos ou vídeos por vez.' : '');
  };

  const publish = async () => {
    if (!selectedFiles.length) {
      setMessage('Escolha pelo menos uma foto ou vídeo.');
      return;
    }
    setPublishing(true);
    setMessage('');
    try {
      const data = new FormData();
      data.append('caption', caption);
      data.append('location', location);
      data.append('hashtags', hashtags);
      data.append('privacy', privacy);
      selectedFiles.forEach((file) => data.append('photos', file));
      await api.post('/social/posts', data);
      setCaption('');
      setLocation('');
      setHashtags('');
      setSelectedFiles([]);
      previews.forEach(URL.revokeObjectURL);
      setPreviews([]);
      setMessage('Publicação realizada!');
      await loadPosts();
    } catch (error) {
      console.error('Erro ao publicar:', error);
      setMessage('Não foi possível publicar. Verifique os arquivos (até 50 MB cada) e tente novamente.');
    } finally {
      setPublishing(false);
    }
  };

  const toggleLike = async (postId: number): Promise<boolean> => {
    try {
      const response = await api.post<{ liked: boolean }>(`/social/posts/${postId}/like`);
      setPosts((current) => current.map((post) => post.id === postId
        ? { ...post, liked: response.data.liked, like_count: post.like_count + (response.data.liked ? 1 : -1) }
        : post));
      return true;
    } catch (error) {
      console.error('Erro ao atualizar curtida:', error);
      setMessage('Não foi possível atualizar a curtida.');
      return false;
    }
  };

  const toggleFollow = async (accountId: number) => {
    try {
      await api.post(`/social/users/${accountId}/follow`);
      await loadCommunity();
    } catch (error) {
      console.error('Erro ao seguir perfil:', error);
      setMessage('Não foi possível atualizar o perfil seguido.');
    }
  };

  const respondToFollowRequest = async (request: FollowRequest, accept: boolean) => {
    try {
      if (accept) {
        await api.post(`/social/users/${user?.id}/follow-requests/${request.user_id}/accept`);
      } else {
        await api.delete(`/social/users/${user?.id}/follow-requests/${request.user_id}`);
      }
      setFollowRequests((current) => current.filter((item) => item.id !== request.id));
      await loadCommunity();
    } catch (error) {
      console.error('Erro ao responder à solicitação para seguir:', error);
      setMessage('Não foi possível responder à solicitação. Tente novamente.');
    }
  };

  const removeFollower = async (follower: SocialUser) => {
    try {
      await api.delete(`/social/users/${user?.id}/followers/${follower.id}`);
      setFollowers((current) => current.filter((item) => item.id !== follower.id));
    } catch (error) {
      console.error('Erro ao remover seguidor:', error);
      setMessage('Não foi possível remover este seguidor.');
    }
  };

  const toggleBlock = async (account: SocialUser) => {
    if (!window.confirm(`Bloquear ${account.full_name}? Essa pessoa não poderá ver seu perfil nem suas publicações.`)) return;
    try {
      const response = await api.post<{ blocked: boolean }>(`/social/users/${account.id}/block`);
      setBlockedUsers((current) => response.data.blocked
        ? [...current, account]
        : current.filter((item) => item.id !== account.id));
      setMessage(response.data.blocked ? `${account.full_name} foi bloqueado.` : `${account.full_name} foi desbloqueado.`);
      await loadCommunity();
      await loadPosts();
    } catch (error) {
      console.error('Erro ao bloquear perfil:', error);
      setMessage('Não foi possível atualizar o bloqueio.');
    }
  };

  const saveProfile = async () => {
    setSavingProfile(true);
    setMessage('');
    try {
      const links = socialLinks.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
      await updateUserProfile({ bio: bio.trim(), socialLinks: links });
      setProfileEditorOpen(false);
      setMessage('Perfil atualizado.');
    } catch (error) {
      console.error('Erro ao salvar perfil social:', error);
      setMessage('Não foi possível salvar seu perfil.');
    } finally {
      setSavingProfile(false);
    }
  };

  const displayedFollowers = relationshipList === 'followers' ? followers : following;
  const filteredPosts = selectedHashtag
    ? posts.filter((post) => post.hashtags.some((tag) => normalizeHashtag(tag) === selectedHashtag))
    : posts;
  const tripPhotos = Array.from(new Map(filteredPosts.flatMap((post) => (
    [...new Map(post.photos.map((photo) => [photo.photo_url, photo])).values()]
      .map((photo) => [photo.photo_url, { post, photo }] as const)
  ))).values());

  const closeViewer = useCallback(() => setViewer(null), []);

  const updateViewerCommentCount = () => {
    if (!viewer) return;
    setPosts((current) => current.map((post) => post.id === viewer.post.id
      ? { ...post, comment_count: post.comment_count + 1 }
      : post));
  };

  return (
    <div className="social-page">
      <Header />
      <main className="social-shell social-full-width">
        <header className="social-page-heading">
          <div>
            <p className="social-eyebrow">TURISMO ACESSÍVEL, EM COMUNIDADE</p>
            <h1>Comunidade TruAcess</h1>
            <p>Compartilhe experiências, conheça viajantes e encontre inspiração para sua próxima viagem.</p>
          </div>
          <span className="social-community-count"><strong>{posts.length}</strong> publicações recentes</span>
        </header>
        <section className="social-profile social-own-profile">
          {user?.profile_picture
            ? <img className="social-avatar social-avatar-image" src={user.profile_picture} alt="" />
            : <div className="social-avatar">{initials(user?.full_name || 'Sua comunidade')}</div>}
          <div className="social-profile-copy">
            <p className="social-eyebrow">SEU PERFIL</p>
            <h1>{user?.full_name || 'Sua comunidade'}</h1>
            {user?.profile?.bio && <p className="social-profile-bio">{user.profile.bio}</p>}
            <div className="social-profile-links">
              {(user?.profile?.socialLinks || []).map((link) => {
                const url = safeExternalUrl(link);
                return url ? <a href={url} key={url} target="_blank" rel="noreferrer">{url}</a> : null;
              })}
            </div>
            <div className="social-stats">
              <span><strong>{myPostCount}</strong> publicações</span>
              <button type="button" onClick={() => setRelationshipList('followers')}><strong>{followers.length}</strong> seguidores</button>
              <button type="button" onClick={() => setRelationshipList('following')}><strong>{following.length}</strong> seguindo</button>
            </div>
            <button type="button" className="social-secondary-button" onClick={() => setProfileEditorOpen((open) => !open)}>
              {profileEditorOpen ? 'Fechar edição' : 'Editar perfil'}
            </button>
          </div>
        </section>

        {profileEditorOpen && (
          <section className="social-profile-editor">
            <h2>Seu perfil público</h2>
            <label>Biografia
              <textarea value={bio} maxLength={500} onChange={(event) => setBio(event.target.value)} placeholder="Conte um pouco sobre você. Emojis são bem-vindos!" rows={4} />
              <small>{bio.length}/500 caracteres</small>
            </label>
            <label>Links (um por linha)
              <textarea value={socialLinks} onChange={(event) => setSocialLinks(event.target.value)} placeholder={'https://instagram.com/seu-perfil\\nhttps://seusite.com'} rows={3} />
            </label>
            <button type="button" className="social-publish" disabled={savingProfile} onClick={() => void saveProfile()}>
              {savingProfile ? 'Salvando...' : 'Salvar perfil'}
            </button>
          </section>
        )}

        <div className="social-layout">
          <div className="social-main-column">
            {followRequests.length > 0 && (
              <section className="social-follow-requests" aria-labelledby="social-follow-requests-title">
                <header>
                  <div><p>NOTIFICAÇÕES</p><h2 id="social-follow-requests-title">Solicitações para seguir</h2></div>
                  <span>{followRequests.length}</span>
                </header>
                <div className="social-follow-request-list">
                  {followRequests.map((request) => (
                    <article className="social-follow-request" key={request.id}>
                      <Link to={`/comunidade/perfil/${request.user_id}`} className="social-follow-request-person">
                        {request.profile_picture
                          ? <img src={request.profile_picture} alt="" />
                          : <span>{initials(request.full_name)}</span>}
                        <span><strong>{request.full_name}</strong><small>Quer seguir você</small></span>
                      </Link>
                      <div>
                        <button type="button" className="social-follow-accept" onClick={() => void respondToFollowRequest(request, true)}>Aceitar</button>
                        <button type="button" className="social-follow-decline" onClick={() => void respondToFollowRequest(request, false)}>Recusar</button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
            <section className="social-composer">
              <div className="social-composer-heading">
                <div><p>COMPARTILHE</p><strong>Conte sua experiência</strong></div>
                <button type="button" aria-expanded={composerOpen} onClick={() => setComposerOpen((open) => !open)}>
                  {composerOpen ? 'Fechar' : 'Nova publicação'}
                </button>
              </div>
              {composerOpen && (
                <>
                  <button type="button" className="social-add-photos" onClick={() => fileInput.current?.click()}>Adicionar fotos ou vídeos</button>
                  <small className="social-upload-help">Até 10 arquivos por publicação. Limite de 50 MB por arquivo.</small>
                  <textarea value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Escreva uma legenda sobre o local..." rows={3} />
                  <div className="social-composer-fields">
                    <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Localização" />
                    <input value={hashtags} onChange={(event) => setHashtags(event.target.value)} placeholder="#turismo #acessibilidade" />
                    <label className="social-privacy">Quem pode ver?
                      <select value={privacy} onChange={(event) => setPrivacy(event.target.value as SocialPost['privacy'])}>
                        <option value="PUBLIC">Todos</option>
                        <option value="FOLLOWERS">Seguidores</option>
                        <option value="PRIVATE">Somente eu</option>
                      </select>
                    </label>
                  </div>
                  <input ref={fileInput} className="social-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple onChange={(event) => chooseFiles(event.target.files)} />
                  {previews.length > 0 && <div className="social-preview-grid">{previews.map((preview, index) => <div key={preview}>{selectedFiles[index]?.type.startsWith('video/') ? <video src={preview} aria-label={`Prévia do vídeo ${index + 1}`} muted playsInline /> : <img src={preview} alt={`Prévia ${index + 1}`} />}<button type="button" aria-label="Remover arquivo" onClick={() => { URL.revokeObjectURL(preview); setPreviews((current) => current.filter((_, item) => item !== index)); setSelectedFiles((current) => current.filter((_, item) => item !== index)); }}>×</button></div>)}</div>}
                  <button type="button" className="social-publish" disabled={publishing || !selectedFiles.length} onClick={() => void publish()}>
                    {publishing ? 'Publicando...' : 'Publicar'}
                  </button>
                </>
              )}
              {message && <p role="status" className="social-message">{message}</p>}
            </section>

            <div className="social-tabs" role="tablist" aria-label="Conteúdo da comunidade">
              <button type="button" role="tab" aria-selected={activeTab === 'posts'} className={activeTab === 'posts' ? 'is-active' : ''} onClick={() => setActiveTab('posts')}>Publicações</button>
              <button type="button" role="tab" aria-selected={activeTab === 'trips'} className={activeTab === 'trips' ? 'is-active' : ''} onClick={() => setActiveTab('trips')}>Viagens</button>
            </div>
            {selectedHashtag && (
              <div className="social-hashtag-filter" role="status">
                <span>Fotos com <strong>#{selectedHashtag}</strong></span>
                <button type="button" onClick={() => filterByHashtag(null)}>Mostrar tudo</button>
              </div>
            )}

            {activeTab === 'posts' ? (
              <section className="social-feed" role="tabpanel">
                <div className="social-section-heading"><div><p>ACOMPANHE</p><h2>{selectedHashtag ? `Fotos com #${selectedHashtag}` : 'Publicações da comunidade'}</h2></div><span>{filteredPosts.length} {filteredPosts.length === 1 ? 'publicação' : 'publicações'}</span></div>
                {loading ? <p role="status">Carregando publicações...</p> : filteredPosts.length ? filteredPosts.map((post) => (
                <article className="social-post" key={post.id}>
                  <header>
                    <Link to={`/comunidade/perfil/${post.user_id}`} className="social-post-identity">
                      {post.author_avatar
                        ? <img className="social-post-avatar" src={post.author_avatar} alt="" />
                        : <span className="social-post-avatar">{initials(post.author_name || 'Pessoa')}</span>}
                      <span><strong>{post.author_name}</strong>{post.is_demo && <small className="social-demo-label">Perfil demonstrativo</small>}{post.location && <small>📍 {post.location}</small>}</span>
                    </Link>
                    {post.user_id === user?.id && <button type="button" onClick={async () => {
                      if (!window.confirm('Excluir esta publicação?')) return;
                      try {
                        await api.delete(`/social/posts/${post.id}`);
                        setPosts((current) => current.filter((item) => item.id !== post.id));
                      } catch (error) {
                        console.error('Erro ao excluir publicação:', error);
                        setMessage('Não foi possível excluir esta publicação.');
                      }
                    }} className="social-post-delete">Excluir</button>}
                  </header>
                  <div className={`social-post-images${post.photos.length === 1 ? ' is-single' : ''}`}>
                    {post.photos.map((photo, mediaIndex) => (
                      <button type="button" className="social-post-media" key={photo.id} aria-label={isSocialVideo(photo) ? 'Expandir vídeo da publicação' : 'Expandir foto da publicação'} onClick={() => setViewer({ post, mediaIndex })}>
                        {isSocialVideo(photo)
                          ? <><video className="social-post-image" src={photo.photo_url} muted playsInline preload="metadata" /><span className="social-video-play" aria-hidden="true">▶</span></>
                          : <img className="social-post-image" src={photo.photo_url} alt={post.caption || 'Publicação da comunidade'} loading="lazy" />}
                      </button>
                    ))}
                  </div>
                  {post.caption && <p className="social-post-caption">{post.caption}</p>}
                  {post.hashtags?.length > 0 && (
                    <div className="social-hashtags">
                      {post.hashtags.map((tag) => (
                        <button type="button" key={tag} aria-pressed={selectedHashtag === normalizeHashtag(tag)} onClick={() => filterByHashtag(tag)}>#{tag}</button>
                      ))}
                    </div>
                  )}
                  <div className="social-post-actions">
                    <button type="button" className={post.liked ? 'is-liked' : ''} aria-label={`${post.like_count} curtidas`} aria-pressed={post.liked} onClick={() => void toggleLike(post.id)}>
                      <IconHeart aria-hidden="true" /> <span>{post.like_count}</span>
                    </button>
                    <button type="button" aria-label={`${post.comment_count} comentários`} onClick={() => setViewer({ post, mediaIndex: 0 })}>
                      <IconMessageCircle aria-hidden="true" /> <span>{post.comment_count}</span>
                    </button>
                  </div>
                </article>
                )) : selectedHashtag
                  ? <div className="social-empty"><strong>Nenhuma publicação com #{selectedHashtag}</strong><p>Escolha outra hashtag ou veja todas as publicações.</p><button type="button" onClick={() => filterByHashtag(null)}>Mostrar todas</button></div>
                  : <div className="social-empty social-feed-empty"><span className="social-feed-empty-icon"><IconCamera width={22} height={22} /></span><strong>O feed está pronto para a primeira história</strong><p>Publique uma fotografia acima para começar.</p></div>}
              </section>
            ) : (
              <section className="social-trips" role="tabpanel">
                <div className="social-section-heading"><p>INSPIRAÇÃO</p><h2>Viagens da comunidade</h2></div>
                {loading ? <p role="status">Carregando viagens...</p> : tripPhotos.length ? (
                  <div className="social-trip-grid">
                    {tripPhotos.map(({ post, photo }) => (
                      <button type="button" className="social-trip-photo" key={photo.photo_url} onClick={() => setViewer({ post, mediaIndex: post.photos.findIndex((item) => item.photo_url === photo.photo_url) })}>
                        {isSocialVideo(photo)
                          ? <><video src={photo.photo_url} muted playsInline preload="metadata" /><i aria-hidden="true">▶</i></>
                          : <img src={photo.photo_url} alt={post.caption || `Viagem de ${post.author_name}`} loading="lazy" />}
                        <span><strong>{post.author_name}</strong><small>{post.location || post.caption}</small></span>
                      </button>
                    ))}
                  </div>
                ) : selectedHashtag
                  ? <div className="social-empty"><strong>Nenhuma foto de viagem com #{selectedHashtag}</strong><p>Tente outra hashtag ou remova o filtro.</p><button type="button" onClick={() => filterByHashtag(null)}>Mostrar todas</button></div>
                  : <div className="social-empty social-feed-empty"><span className="social-feed-empty-icon"><IconCamera width={22} height={22} /></span><strong>Ainda não há fotos de viagens</strong><p>As fotos publicadas pela comunidade aparecerão aqui.</p></div>}
              </section>
            )}
          </div>

          <aside className="social-sidebar">
            <section className="social-featured">
              <div className="social-section-heading"><p>DESCUBRA</p><h2>Perfis para seguir</h2></div>
              <div className="social-accounts">
                {suggestions.map((account) => (
                  <article className="social-account" key={account.id}>
                    <Link to={`/comunidade/perfil/${account.id}`} className="social-account-identity">
                      {account.profile_picture
                        ? <img className="social-account-avatar" src={account.profile_picture} alt="" />
                        : <span className="social-account-avatar">{initials(account.full_name)}</span>}
                      <span><strong>{account.full_name}</strong>{account.is_demo && <small className="social-demo-label">Perfil demonstrativo</small>}<small>{account.follower_count || 0} seguidores</small></span>
                    </Link>
                    <div className="social-account-actions">
                      <button type="button" onClick={() => void toggleFollow(account.id)}>{account.following ? 'Seguindo' : account.follow_requested ? 'Cancelar solicitação' : 'Solicitar para seguir'}</button>
                      <button type="button" className="social-icon-button" onClick={() => void toggleBlock(account)}>Bloquear</button>
                    </div>
                  </article>
                ))}
                {!suggestions.length && <p>Ainda não há outros perfis para sugerir.</p>}
              </div>
            </section>

            {blockedUsers.length > 0 && (
              <section className="social-featured social-blocked">
                <div className="social-section-heading"><p>PRIVACIDADE</p><h2>Perfis bloqueados</h2></div>
                <div className="social-accounts">
                  {blockedUsers.map((account) => (
                    <article className="social-account" key={account.id}>
                      <span className="social-account-identity"><span className="social-account-avatar">{initials(account.full_name)}</span><strong>{account.full_name}</strong></span>
                      <button type="button" onClick={() => void toggleBlock(account)}>Desbloquear</button>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>
      </main>

      {relationshipList && (
        <div className="social-dialog-backdrop" role="presentation" onClick={() => setRelationshipList(null)}>
          <section className="social-dialog" role="dialog" aria-modal="true" aria-labelledby="social-dialog-title" onClick={(event) => event.stopPropagation()}>
            <header><h2 id="social-dialog-title">{relationshipList === 'followers' ? 'Seguidores' : 'Seguindo'}</h2><button type="button" aria-label="Fechar" onClick={() => setRelationshipList(null)}>×</button></header>
            {displayedFollowers.length ? displayedFollowers.map((person) => (
              <div className="social-relationship-row" key={person.id}>
                <Link to={`/comunidade/perfil/${person.id}`} onClick={() => setRelationshipList(null)}>
                  {person.profile_picture ? <img src={person.profile_picture} alt="" /> : <span>{initials(person.full_name)}</span>}
                  <strong>{person.full_name}</strong>
                </Link>
                {relationshipList === 'followers' && <button type="button" onClick={() => void removeFollower(person)}>Remover</button>}
              </div>
            )) : <p>Nenhuma pessoa nesta lista ainda.</p>}
          </section>
        </div>
      )}
      {viewer && (
        <SocialPostViewer
          key={viewer.post.id}
          postId={viewer.post.id}
          media={viewer.post.photos}
          initialMediaIndex={viewer.mediaIndex}
          authorName={viewer.post.author_name}
          authorAvatar={viewer.post.author_avatar}
          caption={viewer.post.caption}
          location={viewer.post.location}
          hashtags={viewer.post.hashtags}
          likeCount={viewer.post.like_count}
          commentCount={viewer.post.comment_count}
          liked={viewer.post.liked}
          onToggleLike={() => toggleLike(viewer.post.id)}
          onCommentAdded={updateViewerCommentCount}
          onHashtagClick={(tag) => { filterByHashtag(tag); closeViewer(); }}
          onClose={closeViewer}
        />
      )}
    </div>
  );
}
