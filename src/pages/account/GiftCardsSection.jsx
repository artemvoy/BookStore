import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getGiftCards } from '../../api.js';
import assetUrl from '../../assetUrl.js';
import { formatPrice, parseServerDate } from '../../components/OrderCard.jsx';
import { GIFT_STATUS, giftDesign } from '../../data/giftCards.js';

const shortDate = (iso) => (iso ? parseServerDate(iso).toLocaleDateString('uk-UA') : '—');

// "Подарункові картки" in the cabinet: cards the user bought on /gift-cards.
export default function GiftCardsSection() {
  const [cards, setCards] = useState(null);

  useEffect(() => {
    // Until the backend has /api/gift-cards it answers 404: show the empty state.
    getGiftCards()
      .then(setCards)
      .catch(() => setCards([]));
  }, []);

  return (
    <section className="account-card account-panel">
      <header className="account-panel-head">
        <h2>Подарункові картки</h2>
        <Link to="/gift-cards" className="btn-accent">
          Придбати картку
        </Link>
      </header>

      {!cards && <p className="account-empty">Завантаження…</p>}
      {cards?.length === 0 && <p className="account-empty">У вас ще немає подарункових карток.</p>}

      {cards?.length > 0 && (
        <ul className="gift-list">
          {cards.map((card) => (
            <li key={card.id} className="gift-list-item">
              <img src={assetUrl(giftDesign(card.design).image)} alt="" />
              <div className="gift-list-info">
                <strong>{formatPrice(card.amount)}</strong>
                <span>
                  Для: {card.recipientName} ({card.recipientEmail})
                </span>
                <span>Надіслати: {shortDate(card.sendDate)} · Діє до: {shortDate(card.expiresAt)}</span>
                {card.code && <code>{card.code}</code>}
              </div>
              <span className={`account-order-status gift-status--${(card.status ?? '').toLowerCase()}`}>
                {GIFT_STATUS[card.status] ?? card.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
