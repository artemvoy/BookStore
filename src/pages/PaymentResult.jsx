import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { cancelOrder, confirmPayment, orderStatusLabel } from '../api.js';
import { formatPrice } from '../components/OrderCard.jsx';
import { fetchOrder, formatTime, isPaid, reorder } from '../reorder.js';
import useAuth from '../useAuth.js';

const POLL_EVERY = 4000;
const POLL_TIMES = 8;

function Shell({ title, tone, children }) {
  return (
    <div className="payment-page">
      <div className="container">
        <section className={`payment-card payment-card--${tone}`} aria-live="polite">
          <h1>{title}</h1>
          {children}
        </section>
      </div>
    </div>
  );
}

function OrderLine({ order }) {
  if (!order) return null;
  return (
    <dl className="payment-order">
      <div>
        <dt>Замовлення</dt>
        <dd>№{order.id}</dd>
      </div>
      <div>
        <dt>Сума</dt>
        <dd>{formatPrice(order.totalAmount)}</dd>
      </div>
      <div>
        <dt>Статус на сервері</dt>
        <dd>{orderStatusLabel(order.status)}</dd>
      </div>
    </dl>
  );
}

// Buy the same books again: put them back in the cart and open checkout.
function useReorder() {
  const navigate = useNavigate();
  const { refreshCart } = useOutletContext();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (order, cancelFirst) => {
    setBusy(true);
    setError('');
    try {
      if (cancelFirst) await cancelOrder(order.id);
      const skipped = await reorder(order);
      refreshCart();
      navigate(skipped.length ? '/cart' : '/checkout', { state: { reorderSkipped: skipped } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return { run, busy, error };
}

// Stripe sends the buyer here after paying: /payment/success?orderId=…&session_id=…
// The page asks the server to check the Stripe session, then shows the status the server keeps.
// Stripe may confirm a few seconds later (webhook), so an unpaid order is re-checked for a while.
export function PaymentSuccess() {
  const loggedIn = useAuth();
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const sessionId = params.get('session_id');
  const [order, setOrder] = useState(null);
  const [phase, setPhase] = useState('checking'); // checking | paid | waiting | closed | error
  const [note, setNote] = useState('');
  const [tries, setTries] = useState(0);
  const timer = useRef(null);

  const check = useCallback(async () => {
    try {
      try {
        await confirmPayment(orderId, sessionId);
      } catch (err) {
        // "Оплата ще не підтверджена в Stripe" and the like: the order status below decides.
        // A 5xx here says nothing useful to the buyer, so only the server's own explanations are shown.
        setNote(err.status && err.status < 500 ? err.message : '');
      }
      const fresh = await fetchOrder(orderId);
      setOrder(fresh);
      if (!fresh) setPhase('error');
      else if (isPaid(fresh.status)) setPhase('paid');
      else if (fresh.status === 'Pending') setPhase('waiting');
      else setPhase('closed');
    } catch (err) {
      setNote(err.message);
      setPhase('error');
    }
  }, [orderId, sessionId]);

  useEffect(() => {
    if (loggedIn && orderId) check();
  }, [loggedIn, orderId, check]);

  // While the server still says Pending, ask again every few seconds (up to ~30 s).
  useEffect(() => {
    if (phase !== 'waiting' || tries >= POLL_TIMES) return undefined;
    timer.current = setTimeout(() => {
      setTries((t) => t + 1);
      check();
    }, POLL_EVERY);
    return () => clearTimeout(timer.current);
  }, [phase, tries, check]);

  if (!loggedIn) return <Navigate to="/sign-in" replace state={{ from: `/payment/success?${params}` }} />;
  if (!orderId)
    return (
      <Shell title="Немає номера замовлення" tone="error">
        <p>Відкрийте замовлення з історії.</p>
        <Link to="/profile/orders" className="btn-accent">
          Історія замовлень
        </Link>
      </Shell>
    );

  if (phase === 'checking')
    return (
      <Shell title="Перевіряємо оплату…" tone="wait">
        <span className="payment-spinner" aria-hidden="true" />
        <p>Запитуємо статус замовлення №{orderId} на сервері.</p>
      </Shell>
    );

  if (phase === 'paid')
    return (
      <Shell title="Оплату підтверджено" tone="ok">
        <OrderLine order={order} />
        <p>Дякуємо! Замовлення оплачене, ми почнемо його збирати. Статус можна стежити в історії замовлень.</p>
        <div className="payment-actions">
          <Link to="/profile/orders" className="btn-accent">
            До історії замовлень
          </Link>
          <Link to="/catalog" className="btn-outline-accent">
            Продовжити покупки
          </Link>
        </div>
      </Shell>
    );

  if (phase === 'waiting')
    return (
      <Shell title="Очікуємо підтвердження оплати" tone="wait">
        {tries < POLL_TIMES && <span className="payment-spinner" aria-hidden="true" />}
        <OrderLine order={order} />
        <p>
          Stripe ще не повідомив серверу про оплату. Зазвичай це займає кілька секунд
          {tries < POLL_TIMES ? ' — сторінка перевіряє статус автоматично.' : '.'}
        </p>
        {tries >= POLL_TIMES && (
          <p className="payment-muted">
            Якщо гроші списано, статус оновиться сам. Книжки зарезервовано до {formatTime(order?.paymentExpiresAt)}.
          </p>
        )}
        {note && <p className="payment-muted">Відповідь сервера: {note}</p>}
        <div className="payment-actions">
          {tries >= POLL_TIMES && (
            <button
              type="button"
              className="btn-accent"
              onClick={() => {
                setTries(0);
                setPhase('checking');
                check();
              }}
            >
              Перевірити ще раз
            </button>
          )}
          <Link to="/profile/orders" className="btn-outline-accent">
            До історії замовлень
          </Link>
        </div>
      </Shell>
    );

  if (phase === 'closed')
    return (
      <Shell title="Оплата не пройшла" tone="error">
        <OrderLine order={order} />
        <p>
          Замовлення вже {order.status === 'Expired' ? 'не дочекалося оплати' : 'скасоване'}: резерв знято, книжки повернулися в
          продаж. Гроші не списувались.
        </p>
        <ReorderButton order={order} label="Купити ці книжки ще раз" />
      </Shell>
    );

  return (
    <Shell title="Не вдалося отримати статус" tone="error">
      <p>{note || `Замовлення №${orderId} не знайдено у вашому акаунті.`}</p>
      <div className="payment-actions">
        <button type="button" className="btn-accent" onClick={() => { setPhase('checking'); check(); }}>
          Спробувати ще раз
        </button>
        <Link to="/profile/orders" className="btn-outline-accent">
          До історії замовлень
        </Link>
      </div>
    </Shell>
  );
}

function ReorderButton({ order, label, cancelFirst = false }) {
  const { run, busy, error } = useReorder();
  return (
    <>
      <div className="payment-actions">
        <button type="button" className="btn-accent" disabled={busy} onClick={() => run(order, cancelFirst)}>
          {busy ? 'Повертаємо книжки в кошик…' : label}
        </button>
        <Link to="/profile/orders" className="btn-outline-accent">
          До історії замовлень
        </Link>
      </div>
      {error && <p className="form-status form-status--error">{error}</p>}
    </>
  );
}

// Stripe's "back" link: /payment/cancel?orderId=… The order stays on the server; the page says what
// happened to the reserved books and how to buy them again.
export function PaymentCancel() {
  const loggedIn = useAuth();
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const [order, setOrder] = useState(undefined);
  const [error, setError] = useState('');
  const [cancelState, setCancelState] = useState(null);

  const load = useCallback(() => {
    setError('');
    fetchOrder(orderId)
      .then(setOrder)
      .catch((err) => setError(err.message));
  }, [orderId]);

  useEffect(() => {
    if (loggedIn && orderId) load();
  }, [loggedIn, orderId, load]);

  if (!loggedIn) return <Navigate to="/sign-in" replace state={{ from: `/payment/cancel?${params}` }} />;

  if (error)
    return (
      <Shell title="Не вдалося отримати статус" tone="error">
        <p>{error}</p>
        <div className="payment-actions">
          <button type="button" className="btn-accent" onClick={load}>
            Спробувати ще раз
          </button>
        </div>
      </Shell>
    );

  if (order === undefined)
    return (
      <Shell title="Перевіряємо замовлення…" tone="wait">
        <span className="payment-spinner" aria-hidden="true" />
      </Shell>
    );

  if (!order)
    return (
      <Shell title="Замовлення не знайдено" tone="error">
        <p>Замовлення №{orderId} немає у вашому акаунті.</p>
        <Link to="/profile/orders" className="btn-accent">
          Історія замовлень
        </Link>
      </Shell>
    );

  if (isPaid(order.status))
    return (
      <Shell title="Замовлення вже оплачено" tone="ok">
        <OrderLine order={order} />
        <Link to="/profile/orders" className="btn-accent">
          До історії замовлень
        </Link>
      </Shell>
    );

  if (order.status === 'Pending' && !cancelState?.done)
    return (
      <Shell title="Оплату не завершено" tone="wait">
        <OrderLine order={order} />
        <p>
          Гроші не списано. Книжки з цього замовлення зарезервовано за вами до{' '}
          <strong>{formatTime(order.paymentExpiresAt)}</strong>. Якщо до цього часу не оплатити, резерв знімається
          автоматично і книжки повертаються в продаж.
        </p>
        <p className="payment-muted">
          Щоб спробувати ще раз, натисніть «Оформити знову»: замовлення скасується, книжки повернуться у ваш кошик, і ви
          отримаєте нове посилання на оплату.
        </p>
        <ReorderButton order={order} label="Оформити знову" cancelFirst />
        <button
          type="button"
          className="payment-link"
          disabled={cancelState?.busy}
          onClick={async () => {
            setCancelState({ busy: true });
            try {
              await cancelOrder(order.id);
              setCancelState({ done: true });
              load();
            } catch (err) {
              setCancelState({ error: err.message });
            }
          }}
        >
          Просто скасувати замовлення
        </button>
        {cancelState?.error && <p className="form-status form-status--error">{cancelState.error}</p>}
      </Shell>
    );

  return (
    <Shell title="Замовлення скасовано" tone="error">
      <OrderLine order={order} />
      <p>Резерв знято: книжки повернулися в продаж. Гроші не списувались.</p>
      <ReorderButton order={order} label="Купити ці книжки ще раз" />
    </Shell>
  );
}
