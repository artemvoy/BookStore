import { Link } from 'react-router-dom';
import { orderStatusLabel } from '../api.js';
import assetUrl from '../assetUrl.js';
import BookCover from './BookCover.jsx';

export const formatPrice = (value) => `${Number(value).toLocaleString('uk-UA', { maximumFractionDigits: 2 })} грн`;

// The backend sends UTC dates without a zone suffix; without one the browser would read them as local time.
export const parseServerDate = (iso) => new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);

export const formatOrderDate = (iso) =>
  parseServerDate(iso).toLocaleString('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export function OrderStatus({ status }) {
  return <span className={`order-status order-status--${status.toLowerCase()}`}>{orderStatusLabel(status)}</span>;
}

// One order: number, date, status, total, and (unless `compact`) its books and delivery details.
export default function OrderCard({ order, compact = false }) {
  const count = order.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <article className="order-card">
      <header className="order-card-head">
        <div>
          <h3 className="order-card-number">
            {compact ? <Link to={`/order/${order.id}`}>Замовлення №{order.id}</Link> : `Замовлення №${order.id}`}
          </h3>
          <time className="order-card-date" dateTime={order.orderDate}>
            {formatOrderDate(order.orderDate)}
          </time>
        </div>
        <OrderStatus status={order.status} />
      </header>

      <dl className="order-card-summary">
        <div>
          <dt>Сума</dt>
          <dd>{formatPrice(order.totalAmount)}</dd>
        </div>
        <div>
          <dt>Товарів</dt>
          <dd>{count} шт.</dd>
        </div>
      </dl>

      {compact ? (
        <p className="order-card-books">{order.items.map((i) => i.bookTitle).join(', ')}</p>
      ) : (
        <>
          <ul className="order-card-items">
            {order.items.map((item) => (
              <li key={item.bookId}>
                <Link to={`/book/${item.bookId}`} className="order-card-cover" tabIndex={-1} aria-hidden="true">
                  <BookCover
                    book={{ title: item.bookTitle, image: assetUrl(item.coverImageUrl), cover: ['#2b1a3d', '#ff2e8a'] }}
                  />
                </Link>
                <Link to={`/book/${item.bookId}`} className="order-card-title">
                  {item.bookTitle}
                </Link>
                <span className="order-card-qty">
                  {item.quantity} × {formatPrice(item.unitPrice)}
                </span>
                <strong>{formatPrice(item.unitPrice * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          {order.shippingAddress && (
            <div className="order-card-address">
              <h4>Доставка та оплата</h4>
              <p>{order.shippingAddress}</p>
            </div>
          )}
        </>
      )}
    </article>
  );
}
