import { Link, useOutletContext } from 'react-router-dom';
import assetUrl from '../../assetUrl.js';
import BookCover from '../../components/BookCover.jsx';
import { formatPrice, parseServerDate } from '../../components/OrderCard.jsx';
import { CheckIcon, TruckIcon } from '../../components/icons.jsx';
import { orderStatusLabel } from '../../api.js';

const STATUS_ICON = { Shipped: TruckIcon, Completed: CheckIcon };

// Short date as in the mockup: 27.11.2026
const shortDate = (iso) => parseServerDate(iso).toLocaleDateString('uk-UA');

function OrderStatusLine({ status }) {
  const Icon = STATUS_ICON[status];
  return (
    <span className={`account-order-status account-order-status--${status.toLowerCase()}`}>
      {Icon && <Icon size={16} />}
      {orderStatusLabel(status)}
    </span>
  );
}

// "Замовлення": every order with its books, newest first; the number opens the full order page.
export default function OrdersSection() {
  const { orders } = useOutletContext();

  return (
    <section className="account-card account-panel">
      <header className="account-panel-head">
        <h2>Замовлення</h2>
        {orders?.length === 0 && (
          <Link to="/catalog" className="btn-accent">
            За покупками
          </Link>
        )}
      </header>

      {!orders && <p className="account-empty">Завантаження…</p>}
      {orders?.length === 0 && <p className="account-empty">Ви ще не оформили жодного замовлення</p>}

      {orders?.map((order) => (
        <article key={order.id} className="account-order">
          <div className="account-order-head">
            <Link to={`/order/${order.id}`} className="account-order-number">
              № {order.id}
            </Link>
            <time dateTime={order.orderDate}>{shortDate(order.orderDate)}</time>
            <OrderStatusLine status={order.status} />
          </div>
          <ul className="account-order-items">
            {order.items.map((item) => (
              <li key={item.bookId} className="cart-line cart-line--compact">
                <Link to={`/book/${item.bookId}`} className="cart-line-cover" tabIndex={-1} aria-hidden="true">
                  <BookCover
                    book={{ title: item.bookTitle, image: assetUrl(item.coverImageUrl), cover: ['#2b1a3d', '#ff2e8a'] }}
                  />
                </Link>
                <div className="cart-line-info">
                  <div className="cart-line-title">
                    <Link to={`/book/${item.bookId}`}>{item.bookTitle}</Link>
                    <span className="coins-badge">x2 YOUкоїнів</span>
                  </div>
                  {item.authorFullName && <p className="cart-line-author">{item.authorFullName}</p>}
                  <p className="cart-line-qty">{item.quantity} шт</p>
                </div>
                <div className="cart-line-side">
                  <strong className="cart-line-price">{formatPrice(item.unitPrice * item.quantity)}</strong>
                </div>
              </li>
            ))}
          </ul>
          <p className="account-order-total">
            Разом: <strong>{formatPrice(order.totalAmount)}</strong>
          </p>
        </article>
      ))}
    </section>
  );
}
