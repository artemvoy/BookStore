import { Link, Navigate, useParams } from 'react-router-dom';
import assetUrl from '../assetUrl.js';
import RichText from '../components/RichText.jsx';
import { ChevronRight } from '../components/icons.jsx';
import { PROMOTIONS, promotionBySlug } from '../data/promotions.js';
import Catalog from './Catalog.jsx';

// /promotions — every current promotion as a card (photo, title, short text).
export function PromotionsList() {
  return (
    <div className="promotions-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Навігація">
          <Link to="/">Головна</Link>
          <ChevronRight size={14} />
          <span aria-current="page">Акції</span>
        </nav>
        <h1 className="page-title promotions-title">Акції</h1>

        <ul className="promotions-grid">
          {PROMOTIONS.map((promo) => (
            <li key={promo.slug}>
              <Link to={`/promotions/${promo.slug}`} className="promotion-card">
                <img src={assetUrl(promo.image)} alt="" width="230" height="260" loading="lazy" />
                <div className="promotion-card-body">
                  <h2>{promo.title}</h2>
                  <p>
                    <RichText text={promo.text} />
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// /promotions/:slug — the promotion's heading and text above the catalog's filters and books.
export function PromotionPage() {
  const { slug } = useParams();
  const promo = promotionBySlug(slug);
  if (!promo) return <Navigate to="/promotions" replace />;
  return <Catalog key={slug} promo={promo} />;
}
