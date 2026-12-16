import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { getOrders } from '../api.js';
import BookCover from '../components/BookCover.jsx';
import OrderCard, { OrderStatus, formatPrice } from '../components/OrderCard.jsx';
import { ChevronRight } from '../components/icons.jsx';
import useAuth from '../useAuth.js';

// /order/:id — the order as the server has it, so number, sum and status survive a reload.
// Straight after checkout (router state `justPlaced`) the mockup's thank-you block is shown on top.
export default function OrderSuccess() {
  const { id } = useParams();
  const { state } = useLocation();
  const loggedIn = useAuth();
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!loggedIn) return undefined;
    let alive = true;
    getOrders()
      .then((orders) => {
        if (!alive) return;
        const found = orders.find((o) => String(o.id) === id);
        setOrder(found ?? null);
        setStatus(found ? 'ready' : 'missing');
      })
      .catch(() => alive && setStatus('error'));
    return () => {
      alive = false;
    };
  }, [id, loggedIn]);

  if (!loggedIn) return <Navigate to="/sign-in" replace state={{ from: `/order/${id}` }} />;

  return (
    <div className="order-page">
      {state?.justPlaced && order && (
        <section className="order-success">
          <div className="container order-success-inner">
            {state.cover && (
              <div className="order-success-cover">
                <BookCover book={state.cover} />
              </div>
            )}
            <h1>Дякуємо за замовлення!</h1>
            <p>
              Ваше замовлення <strong>№{order.id}</strong> на суму <strong>{formatPrice(order.totalAmount)}</strong> успішно
              оформлене.
              <br />
              Статус: <OrderStatus status={order.status} />
            </p>
            <Link to="/catalog" className="btn-accent">
              Продовжити покупки
            </Link>
          </div>
        </section>
      )}

      <div className="container order-page-body">
        <nav className="breadcrumbs" aria-label="Навігація">
          <Link to="/">Головна</Link>
          <ChevronRight size={14} />
          <Link to="/profile/orders">Мої замовлення</Link>
          <ChevronRight size={14} />
          <span aria-current="page">Замовлення №{id}</span>
        </nav>

        {status === 'loading' && <p className="catalog-empty">Завантаження…</p>}
        {status === 'missing' && <p className="catalog-empty">Замовлення №{id} не знайдено у вашому акаунті.</p>}
        {status === 'error' && <p className="catalog-empty">Не вдалося завантажити замовлення. Спробуйте оновити сторінку пізніше.</p>}
        {order && <OrderCard order={order} />}
        {order && (
          <p className="order-page-links">
            <Link to="/profile/orders">Усі мої замовлення</Link>
          </p>
        )}
      </div>
    </div>
  );
}
