import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { checkout, getAddresses, getCart, removeCartItem, updateCartItem } from '../api.js';
import BookCover from '../components/BookCover.jsx';
import CartSummary from '../components/CartSummary.jsx';
import { ChevronRight, PlusIcon } from '../components/icons.jsx';
import useAuth from '../useAuth.js';
import useProfile from '../useProfile.js';
import { CITIES, DELIVERY, deliveryById } from '../delivery.js';
import { EMAIL_RE } from '../validation.js';
import { EmptyCart, coverOf } from './CartPage.jsx';
import { FEATURES } from '../features.js';


// The server takes payment only online through Stripe Checkout (POST /orders/checkout returns paymentUrl).
const PAYMENT_LABEL = 'Оплата карткою онлайн';


const PHONE_RE = /^\d{9}$/;

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  delivery: DELIVERY[0].id,
  city: '',
  detail: '',
};

// What the buyer typed survives a trip to the cart (e.g. after a stock problem) and a reload.
// sessionStorage keeps it to this tab; it is cleared once the order goes through.
const DRAFT_KEY = 'checkoutDraft';

function readDraft() {
  try {
    return { ...EMPTY_FORM, ...JSON.parse(sessionStorage.getItem(DRAFT_KEY)) };
  } catch {
    return EMPTY_FORM;
  }
}

function saveDraft(form) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
  } catch {
    // Without storage the form simply isn't remembered.
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // nothing to clear
  }
}

// What the backend's INSUFFICIENT_STOCK shortage says about one cart line (agreed format:
// { bookId, bookTitle, requestedQuantity, availableStock }).
const shortageText = (s) => (s.availableStock > 0 ? `Доступно лише ${s.availableStock} шт.` : 'Немає в наявності');

// Banner with the server's message and a one-click fix for each book that ran out.
function StockProblems({ message, shortages, items, busy, onFix }) {
  return (
    <div className="stock-problems" role="alert">
      <p className="stock-problems-title">{message}</p>
      <ul>
        {shortages.map((s) => {
          const inCart = items.some((i) => i.bookId === s.bookId);
          return (
            <li key={s.bookId}>
              <span>
                «{s.bookTitle}»: у кошику {s.requestedQuantity} шт. {shortageText(s)}
              </span>
              {inCart && (
                <button type="button" className="btn-outline-accent btn-small" disabled={busy} onClick={() => onFix(s)}>
                  {s.availableStock > 0 ? `Оновити до ${s.availableStock} шт.` : 'Видалити з кошика'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="stock-problems-note">Кошик і ваші дані доставки збережено. Виправте кількість і натисніть «Оформити замовлення» ще раз.</p>
    </div>
  );
}

function validate(form) {
  const errors = {};
  if (!form.firstName.trim()) errors.firstName = "Введіть ім'я";
  if (!form.lastName.trim()) errors.lastName = 'Введіть прізвище';
  if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Невірний формат email';
  if (!PHONE_RE.test(form.phone.replace(/\D/g, ''))) errors.phone = '9 цифр після +380';
  if (!form.city.trim()) errors.city = 'Вкажіть місто';
  if (!form.detail.trim()) errors.detail = 'Заповніть це поле';
  return errors;
}

function Field({ label, error, children }) {
  return (
    <label className={`checkout-field${error ? ' has-error' : ''}`}>
      <span>{label}</span>
      {children}
      {error && <small>{error}</small>}
    </label>
  );
}

function PromoCode() {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');

  return (
    <section className="promo-box">
      <div className="promo-box-head">
        <h2>Промокод</h2>
        {!open && (
          <button type="button" className="promo-box-add" onClick={() => setOpen(true)}>
            <PlusIcon size={16} /> Додати промокод
          </button>
        )}
      </div>
      {open && (
        <div className="promo-box-form">
          <input
            value={code}
            placeholder="Введіть промокод"
            aria-label="Промокод"
            onChange={(e) => {
              setCode(e.target.value);
              setMessage('');
            }}
          />
          <button
            type="button"
            className="btn-primary"
            disabled={!code.trim()}
            // The backend has no promo codes yet, so every code is reported as unknown.
            onClick={() => setMessage('Такого промокоду не існує')}
          >
            Застосувати
          </button>
          {message && <small className="form-status form-status--error">{message}</small>}
        </div>
      )}
    </section>
  );
}

export default function CheckoutPage() {
  const loggedIn = useAuth();
  const profile = useProfile();
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const { refreshCart } = useOutletContext();
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(readDraft);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [sending, setSending] = useState(false);
  // Books the server refused (400 with code INSUFFICIENT_STOCK), matched to cart lines by bookId.
  const [shortages, setShortages] = useState([]);
  const [fixing, setFixing] = useState(false);

  const loadCart = () => getCart().then(setItems).catch(() => setItems([]));
  const [addresses, setAddresses] = useState([]);
  const [addressesError, setAddressesError] = useState('');
  const [usedAddress, setUsedAddress] = useState(null);

  // Saved addresses from the cabinet: the default one fills an untouched delivery block.
  const loadAddresses = () => {
    setAddressesError('');
    getAddresses()
      .then((list) => {
        setAddresses(list);
        const preferred = list.find((a) => a.isDefault) ?? list[0];
        if (preferred)
          setForm((f) => {
            if (f.city || f.detail) return f;
            setUsedAddress(preferred);
            return { ...f, delivery: preferred.method, city: preferred.city, detail: preferred.detail };
          });
      })
      .catch((err) => setAddressesError(err.message));
  };

  useEffect(() => {
    if (loggedIn) loadAddresses();
  }, [loggedIn]);

  const applyAddress = (id) => {
    const a = addresses.find((x) => String(x.id) === id);
    if (!a) return;
    setForm((f) => ({ ...f, delivery: a.method, city: a.city, detail: a.detail }));
    setUsedAddress(a);
    setErrors((errs) => ({ ...errs, city: undefined, detail: undefined }));
  };

  useEffect(() => {
    if (loggedIn) loadCart();
  }, [loggedIn]);

  useEffect(() => {
    saveDraft(form);
  }, [form]);

  useEffect(() => {
    if (!profile) return;
    setForm((f) => ({
      ...f,
      firstName: f.firstName || profile.firstName || '',
      lastName: f.lastName || profile.lastName || '',
      email: f.email || profile.email,
    }));
  }, [profile]);

  if (!loggedIn) return <Navigate to="/sign-in" replace state={{ from: '/checkout' }} />;

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((errs) => ({ ...errs, [name]: undefined }));
  };
  const update = (name) => (e) => set(name, e.target.value);

  const delivery = deliveryById(form.delivery);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      document.querySelector('.checkout-field.has-error input')?.focus();
      return;
    }

    const phone = `+380${form.phone.replace(/\D/g, '')}`;
    const address = [
      `Отримувач: ${form.firstName.trim()} ${form.lastName.trim()}, ${phone}, ${form.email.trim()}`,
      `Доставка: ${delivery.label}, м. ${form.city.trim()}, ${delivery.detail.toLowerCase()}: ${form.detail.trim()}`,
      `Оплата: ${PAYMENT_LABEL}`,
    ].join('\n');

    setSending(true);
    setServerError('');
    setShortages([]);
    try {
      const { orderId, paymentUrl } = await checkout(address);
      clearDraft();
      refreshCart();
      // With Stripe configured the backend returns its payment page; Stripe then sends the buyer to /payment/success.
      if (paymentUrl) window.location.assign(paymentUrl);
      else navigate(`/order/${orderId}`, { replace: true, state: { justPlaced: true, cover: coverOf(items[0]) } });
    } catch (err) {
      if (err.data?.code === 'INSUFFICIENT_STOCK' && err.data.shortages?.length) {
        // Nothing was ordered and the cart is untouched; show what ran out with fresh stock numbers.
        setShortages(err.data.shortages);
        setServerError(err.data.message);
        await loadCart();
        document.querySelector('.stock-problems')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (err.status >= 500 || !err.status) {
        // E.g. the server could not open a Stripe session: nothing was ordered and the cart is untouched.
        setServerError('Не вдалося створити оплату. Замовлення не оформлено, кошик і ваші дані збережено — спробуйте ще раз.');
      } else {
        setServerError(err.message);
      }
      setSending(false);
    }
  };

  const fixShortage = async (shortage) => {
    setFixing(true);
    try {
      const line = items.find((i) => i.bookId === shortage.bookId);
      if (line) {
        if (shortage.availableStock > 0) await updateCartItem(line.id, shortage.availableStock);
        else await removeCartItem(line.id);
      }
      const left = shortages.filter((s) => s.bookId !== shortage.bookId);
      setShortages(left);
      if (left.length === 0) setServerError('');
      await loadCart();
      refreshCart();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setFixing(false);
    }
  };

  const shortageOf = (item) => shortages.find((s) => s.bookId === item.bookId);

  let body;
  if (!items) body = <p className="catalog-empty">Завантаження…</p>;
  else if (items.length === 0) body = <EmptyCart />;
  else
    body = (
      <form className="cart-layout" onSubmit={handleSubmit} noValidate>
        <div className="checkout-main">
          <section className="cart-panel">
            <div className="cart-panel-head">
              <h2 className="cart-panel-title">Замовлення</h2>
              <Link to="/cart" className="checkout-edit" aria-label="Змінити замовлення">
                ✎
              </Link>
            </div>
            {routeState?.reorderSkipped?.length > 0 && (
              <div className="stock-problems" role="status">
                <p className="stock-problems-title">Не все вдалося повернути в кошик:</p>
                <ul>
                  {routeState.reorderSkipped.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
            {shortages.length > 0 && (
              <StockProblems message={serverError} shortages={shortages} items={items} busy={fixing} onFix={fixShortage} />
            )}
            <ul className="cart-lines">
              {items.map((item) => (
                <li key={item.id} className={`cart-line cart-line--compact${shortageOf(item) ? ' cart-line--short' : ''}`}>
                  <span className="cart-line-cover">
                    <BookCover book={coverOf(item)} />
                  </span>
                  <div className="cart-line-info">
                    <div className="cart-line-title">
                      <span>{item.bookTitle}</span>
                      {FEATURES.bonuses && <span className="coins-badge">x2 YOUкоїнів</span>}
                    </div>
                    <p className="cart-line-author">{item.authorFullName}</p>
                    <p className="cart-line-qty">{item.quantity} шт</p>
                    {shortageOf(item) && (
                      <p className="form-status form-status--error">
                        {shortageText(shortageOf(item))}
                      </p>
                    )}
                  </div>
                  <div className="cart-line-side">
                    <strong className="cart-line-price">{item.price * item.quantity} грн</strong>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="cart-panel">
            <h2 className="cart-panel-title">Ваші контактні дані</h2>
            <div className="checkout-grid">
              <Field label="Ім'я" error={errors.firstName}>
                <input autoComplete="given-name" placeholder="Введіть ваше ім'я" value={form.firstName} onChange={update('firstName')} />
              </Field>
              <Field label="Прізвище" error={errors.lastName}>
                <input autoComplete="family-name" placeholder="Введіть ваше прізвище" value={form.lastName} onChange={update('lastName')} />
              </Field>
              <Field label="Email" error={errors.email}>
                <input type="email" autoComplete="email" placeholder="Введіть вашу електронну адресу" value={form.email} onChange={update('email')} />
              </Field>
              <Field label="Номер телефону" error={errors.phone}>
                <span className="phone-input">
                  <span className="phone-flag" aria-hidden="true" />
                  <span className="phone-prefix">+380</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="XX XXX XX XX"
                    maxLength={12}
                    value={form.phone}
                    onChange={update('phone')}
                  />
                </span>
              </Field>
            </div>

            <h2 className="cart-panel-title checkout-subtitle">Доставка</h2>
            {addressesError && (
              <div className="retry-box" role="alert">
                <span>Не вдалося завантажити збережені адреси. Можна ввести адресу вручну.</span>
                <button type="button" onClick={loadAddresses}>
                  Спробувати ще раз
                </button>
              </div>
            )}
            {usedAddress && form.city === usedAddress.city && form.detail === usedAddress.detail && (
              <p className="checkout-used-address">
                Підставлено {usedAddress.isDefault ? 'типову ' : ''}адресу з кабінету. Її можна змінити тут або в{' '}
                <Link to="/profile/addresses">«Моїх адресах»</Link>.
              </p>
            )}
            {addresses.length > 0 && (
              <label className="checkout-field checkout-saved">
                <span>Збережені адреси</span>
                <select defaultValue="" onChange={(e) => applyAddress(e.target.value)}>
                  <option value="" disabled>
                    Оберіть адресу з кабінету
                  </option>
                  {addresses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {deliveryById(a.method).label}, {a.city}, {a.detail}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="checkout-radios">
              {DELIVERY.map((d) => (
                <div key={d.id} className="checkout-option">
                  <label className="radio">
                    <input
                      type="radio"
                      name="delivery"
                      checked={form.delivery === d.id}
                      onChange={() => {
                        set('delivery', d.id);
                        set('detail', '');
                      }}
                    />
                    {d.label}
                    {d.free && <span className="free-delivery">Безкоштовна доставка</span>}
                  </label>
                  {form.delivery === d.id && (
                    <div className="checkout-grid checkout-option-fields">
                      <Field label="Місто" error={errors.city}>
                        <input list="checkout-cities" placeholder="Виберіть місто" value={form.city} onChange={update('city')} />
                      </Field>
                      <Field label={d.detail} error={errors.detail}>
                        <input placeholder={d.placeholder} value={form.detail} onChange={update('detail')} />
                      </Field>
                    </div>
                  )}
                </div>
              ))}
              <datalist id="checkout-cities">
                {CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <h2 className="cart-panel-title checkout-subtitle">Оплата</h2>
            <div className="checkout-radios">
              <label className="radio">
                <input type="radio" name="payment" checked readOnly />
                {PAYMENT_LABEL}
              </label>
              <p className="checkout-payment-note">
                Після «Оформити замовлення» відкриється захищена сторінка оплати. Книжки резервуються за вами на 30
                хвилин; якщо не оплатити, резерв знімається автоматично.
              </p>
            </div>
          </section>
        </div>

        <div className="checkout-side">
          {FEATURES.promoCodes && <PromoCode />}
          <CartSummary
            items={items}
            label="Всього товарів"
            action={
              <>
                {Object.values(errors).some(Boolean) && (
                  <p className="form-status form-status--error" role="alert">
                    Перевірте виділені поля
                  </p>
                )}
                {serverError && (
                  <p className="form-status form-status--error" role="alert">
                    {serverError}
                  </p>
                )}
                <button type="submit" className="btn-accent btn-block" disabled={sending}>
                  {sending ? 'Оформлюємо…' : 'Оформити замовлення'}
                </button>
              </>
            }
          />
        </div>
      </form>
    );

  return (
    <div className="cart-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Навігація">
          <Link to="/">Головна</Link>
          <ChevronRight size={14} />
          <Link to="/cart">Ваша корзина</Link>
          <ChevronRight size={14} />
          <span aria-current="page">Оформлення замовлення</span>
        </nav>
        <h1 className="page-title checkout-title">Оформлення замовлення</h1>
        {body}
      </div>
    </div>
  );
}
