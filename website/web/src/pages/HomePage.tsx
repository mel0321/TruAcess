import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { IconShield, IconMapPin, IconUsers, IconRamp, IconBrain, IconCulture, IconMuseum, IconRestaurant, IconHotel, IconHeart } from '../components/Icons';
import type { Place } from '../types';
import { getPlaceCategoryLabel } from '../utils/placeCategories';
import { getDistinctPlacePhotoUrls } from '../utils/placePhotos';

export function HomePage() {
  const { user } = useAuth();
  const { addFavorite, removeFavorite, isFavorite } = useFavorites();
  const navigate = useNavigate();
  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/places', { params: { limit: 500 } })
      .then(res => setPlaces(res.data.places || res.data || []))
      .catch(err => {
        console.error('Erro ao carregar locais:', err);
        setLoadError('Não foi possível carregar os locais. Verifique se o servidor está funcionando.');
      })
      .finally(() => setLoading(false));
  }, []);

  const uniqueCategories = Array.from(new Set(places.map(p => p.category))).filter(Boolean);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'ACCOMMODATION':
        return <IconHotel width={20} height={20} />;
      case 'GASTRONOMY':
        return <IconRestaurant width={20} height={20} />;
      case 'TOURIST_ATTRACTION':
        return <IconMuseum width={20} height={20} />;
      default:
        return <IconCulture width={20} height={20} />;
    }
  };

  const filteredPlaces = places.filter(place => selectedCategory === 'todos' || place.category === selectedCategory);
  const featuredPlace = places.find((place) => getDistinctPlacePhotoUrls(place).length > 0) || places[0];
  const featuredPlacePhotos = featuredPlace ? getDistinctPlacePhotoUrls(featuredPlace) : [];

  const handleFavoriteToggle = (placeId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (isFavorite(placeId)) {
      removeFavorite(placeId);
    } else if (!addFavorite(placeId)) {
      navigate('/login');
    }
  };

  return (
    <div>
      <Header />

      <section className="home-hero">
        <div className="home-hero-copy">
          <p className="home-hero-eyebrow"><span aria-hidden="true" /> SUA PRÓXIMA AVENTURA COMEÇA AQUI</p>
          <h1>Viajar do seu jeito <span>começa aqui.</span></h1>
          <p className="home-hero-description">Descubra lugares incríveis, confira informações de acessibilidade e escolha seu próximo passeio com mais confiança.</p>
          <div className="home-hero-facts" aria-label="Informações sobre a TruAcess">
            <span><strong>{loading ? '—' : places.length}</strong><small>locais para explorar</small></span>
            <span><strong>{loading ? '—' : uniqueCategories.length}</strong><small>categorias de lugares</small></span>
          </div>
        </div>
        <div className="home-hero-visual">
          <div className="home-floating-note home-floating-note-top"><span aria-hidden="true">✦</span> Um lugar novo espera por você</div>
          {featuredPlace && (
            <Link to={`/local/${featuredPlace.id}`} className="home-hero-preview" aria-label={`Conheça ${featuredPlace.establishment_name}`}>
              <div className="home-preview-image">
                {featuredPlacePhotos.length > 0
                  ? <img src={featuredPlacePhotos[0]} alt={featuredPlace.establishment_name} />
                  : <span className="home-preview-placeholder">{getPlaceCategoryLabel(featuredPlace.category)}</span>}
                <span>DESTINO EM DESTAQUE</span>
                <span className="home-brand-art" aria-label="Marca TruAcess">
                  <img src="/images/truacess-mark.png" alt="" />
                </span>
              </div>
              <div className="home-preview-content">
                <p><IconMapPin width={16} height={16} /> {featuredPlace.city}{featuredPlace.state ? `, ${featuredPlace.state}` : ''}</p>
                <h2>{featuredPlace.establishment_name}</h2>
                <span className="home-preview-link">Ver informações do local</span>
              </div>
            </Link>
          )}
          <div className="home-floating-note home-floating-note-bottom">
            <span className="home-floating-note-icon"><IconRamp width={21} height={21} /></span>
            <span><strong>Viaje com mais autonomia</strong><small>no seu ritmo, do seu jeito</small></span>
          </div>
        </div>
      </section>

      <section className="home-benefits" aria-label="Como a TruAcess ajuda">
        <article><span><IconRamp width={21} height={21} /></span><div><strong>Acessibilidade em foco</strong><p>Veja os recursos informados por cada local.</p></div></article>
        <article><span><IconShield width={21} height={21} /></span><div><strong>Planejamento com clareza</strong><p>Consulte detalhes antes de sair de casa.</p></div></article>
        <article><span><IconUsers width={21} height={21} /></span><div><strong>Vivências compartilhadas</strong><p>Descubra relatos de quem já esteve lá.</p></div></article>
      </section>

      <section className="home-category-bar">
        <div className="container">
          <div className="home-category-title"><strong>O que você quer explorar?</strong><span>Escolha uma categoria</span></div>
          <div className="home-category-list" role="group" aria-label="Filtrar locais por categoria">
            <button className={`home-category-chip${selectedCategory === 'todos' ? ' is-selected' : ''}`} onClick={() => setSelectedCategory('todos')}>Todos</button>
            {uniqueCategories.map((cat, index) => (
              <button key={index} className={`home-category-chip${selectedCategory === cat ? ' is-selected' : ''}`} onClick={() => setSelectedCategory(cat)}>
                {getCategoryIcon(cat)} {getPlaceCategoryLabel(cat)}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="destinations-section home-destinations-section">
        <div className="container">
          <div className="home-section-heading">
            <div><p className="eyebrow">EXPLORE A TRUACESS</p><h2>Todos os locais para sua próxima viagem</h2><p className="home-results-description">Explore {places.length} opções e filtre por categoria para encontrar o lugar certo.</p></div>
            <Link to="/destinos">Abrir filtros avançados</Link>
          </div>
          {loadError && <p role="alert">{loadError}</p>}
          <div className="destinations-grid home-destinations-grid">
            {loading ? (
              <p className="home-loading" role="status">Carregando todos os locais...</p>
            ) : filteredPlaces.length === 0 && !loadError ? (
              <p className="home-loading" role="status">Não encontramos locais nesta categoria.</p>
            ) : filteredPlaces.map((place) => (
              <article key={place.id} className="destination-card home-destination-card">
                <Link to={`/local/${place.id}`} className="home-destination-link">
                  <div className={`destination-img${getDistinctPlacePhotoUrls(place).length > 1 ? ' has-photo-mosaic' : ''}`}>
                    {getDistinctPlacePhotoUrls(place).length ? (
                      getDistinctPlacePhotoUrls(place).slice(0, 4).map((photoUrl, index) => (
                        <img key={photoUrl} src={photoUrl} alt={index === 0 ? place.establishment_name : ''} loading="lazy" />
                      ))
                    ) : <span className="destination-no-photo">Foto ainda não cadastrada</span>}
                    {getDistinctPlacePhotoUrls(place).length > 1 && <span className="destination-photo-count">{getDistinctPlacePhotoUrls(place).length} fotos</span>}
                    <div className="destination-pin"></div>
                  </div>
                  <div className="destination-content">
                    <div className="destination-badges">
                      {place.has_access_ramp && <div className="badge-access"><IconRamp width={16} height={16} /> Acesso Físico</div>}
                      {place.has_asd_friendly_space && <div className="badge-access"><IconBrain width={16} height={16} /> TEA</div>}
                    </div>
                    {(place.has_sign_language_interpreter || place.has_braille_signage) && (
                      <div className="stars" aria-label="Recursos de comunicação disponíveis">
                        <span>Recursos de comunicação disponíveis</span>
                      </div>
                    )}
                    <div className="destination-title">{place.establishment_name}</div>
                    <p className="home-place-location"><IconMapPin width={15} height={15} /> {place.city}{place.state ? `, ${place.state}` : ''}</p>
                    <div className="home-place-footer">
                      <span>{getPlaceCategoryLabel(place.category)}</span>
                      <span>{place.average_rating != null ? `${place.average_rating.toFixed(1)} / 5` : 'Conhecer local'}</span>
                    </div>
                  </div>
                </Link>
                <button
                  type="button"
                  className={`home-favorite-toggle${isFavorite(place.id) ? ' is-saved' : ''}`}
                  onClick={() => handleFavoriteToggle(place.id)}
                  aria-label={`${isFavorite(place.id) ? 'Remover dos favoritos' : 'Salvar nos favoritos'}: ${place.establishment_name}`}
                  aria-pressed={isFavorite(place.id)}
                >
                  <IconHeart width={19} height={19} fill={isFavorite(place.id) ? 'currentColor' : 'none'} />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-section home-about-section">
        <div className="about-content home-about-content">
          <div className="home-about-copy">
            <p className="eyebrow">SOBRE A TRUACESS</p>
            <h2>Mais informação para escolher. Mais autonomia para viajar.</h2>
            <p className="about-description">
              A TruAcess reúne informações de acessibilidade, locais para conhecer e experiências de viajantes para ajudar você a planejar passeios que façam sentido para suas necessidades.
            </p>
            <div className="home-about-actions">
              <Link to="/sobre"><span>Conheça nosso propósito</span><span aria-hidden="true">→</span></Link>
            </div>
          </div>
          <div className="home-about-benefits" aria-label="Benefícios da TruAcess">
            <article>
              <span><IconShield width={20} height={20} /></span>
              <div><strong>Mais confiança</strong><p>Informações úteis para planejar cada passeio.</p></div>
            </article>
            <article>
              <span><IconMapPin width={20} height={20} /></span>
              <div><strong>Acessibilidade em foco</strong><p>Conheça recursos disponíveis em cada local.</p></div>
            </article>
            <article>
              <span><IconUsers width={20} height={20} /></span>
              <div><strong>Experiências compartilhadas</strong><p>Relatos de viajantes ajudam toda a comunidade.</p></div>
            </article>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <Link to="/" className="logo">
                <span className="tru">Tru</span><span className="access">Acess</span>
              </Link>
              <p className="footer-tagline">Viagens acessíveis com mais autonomia e confiança.</p>
              <p className="footer-description">Encontre informações de acessibilidade e relatos de viajantes para planejar cada passeio com mais clareza.</p>
            </div>
            <div>
              <h4>Explore</h4>
              <ul>
                <li><Link to="/">Início</Link></li>
                <li><Link to="/destinos">Destinos</Link></li>
                <li><Link to="/comunidade">Comunidade</Link></li>
                <li><Link to="/sobre">Sobre a TruAcess</Link></li>
              </ul>
            </div>
            <div>
              <h4>Sua conta</h4>
              <ul>
                <li><Link to="/login">Entrar</Link></li>
                <li><Link to="/register">Criar conta</Link></li>
                <li><Link to="/onboarding">Preferências de acessibilidade</Link></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>© 2026 TruAcess · Turismo acessível com informação e autonomia.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}