import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import assetUrl from '../../assetUrl.js';
import BookCover from '../../components/BookCover.jsx';
import { formatPrice, parseServerDate } from '../../components/OrderCard.jsx';
import { CheckIcon, TruckIcon } from '../../components/icons.jsx';
import { cancelOrder, orderStatusLabel } from '../../api.js';
import { formatTime, reorder } from '../../reorder.js';
import { FEATURES } from '../../features.js';

const STATUS_ICON = { Shipped: TruckIcon, Completed: CheckIcon, Delivered: CheckIcon };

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
  const { orders, reloadOrders, refreshCart } = useOutletContext();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  // Only unpaid (Pending) orders can be cancelled; the backend returns their books to stock.
  const handleCancel = async (order) => {
    if (!window.confirm(`Скасувати замовлення №${order.id}?`)) return;
    setBusyId(order.id);
    setError('');
    try {
      await cancelOrder(order.id);
      await reloadOrders();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  // Cancelled / expired orders: put the same books back in the cart and go to checkout.
  const handleReorder = async (order) => {
    setBusyId(order.id);
    setError('');
    try {
      const skipped = await reorder(order);
      refreshCart?.();
      navigate(skipped.length ? '/cart' : '/checkout', { state: { reorderSkipped: skipped } });
    } catch (err) {
      setError(err.message);
      setBusyId(null);
    }
  };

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

      {error && (
        <p className="form-status form-status--error" role="alert">
          {error}
        </p>
      )}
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
            {order.status === 'Pending' && order.paymentExpiresAt && (
              <span className="account-order-deadline">резерв до {formatTime(order.paymentExpiresAt)}</span>
            )}
            {(order.status === 'Cancelled' || order.status === 'Expired') && (
              <button
                type="button"
                className="account-order-cancel"
                disabled={busyId === order.id}
                onClick={() => handleReorder(order)}
              >
                Купити знову
              </button>
            )}
            {order.status === 'Pending' && (
              <button
                type="button"
                className="account-order-cancel"
                disabled={busyId === order.id}
                onClick={() => handleCancel(order)}
              >
                Скасувати
              </button>
            )}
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
                    {FEATURES.bonuses && <span className="coins-badge">x2 YOUкоїнів</span>}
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
