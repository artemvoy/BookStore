import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createGiftCard } from '../api.js';
import assetUrl from '../assetUrl.js';
import LogoMark from '../components/LogoMark.jsx';
import Modal from '../components/Modal.jsx';
import { CalendarIcon, ChevronRight } from '../components/icons.jsx';
import { GIFT_DESIGNS, GIFT_MAX, GIFT_MIN, GIFT_RULES, giftDesign } from '../data/giftCards.js';
import useAuth from '../useAuth.js';
import { EMAIL_RE } from '../validation.js';

const RULE_ICONS = {
  bag: <path d="M6 8h12l-1 12H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2" />,
  wallet: <path d="M4 7h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4V7Zm0 0 11-3v3M16 13h1" />,
  cash: <path d="M3 7h18v10H3zM12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 10v4M18 10v4" />,
  calendar: <path d="M5 5h14v15H5zM5 10h14M8 3v4M16 3v4M15 15l1.5 1.5" />,
};

const today = () => new Date().toISOString().slice(0, 10);
const EMPTY = { recipientName: '', recipientEmail: '', amount: '', sendDate: '', message: '' };

function validate(form) {
  const errors = {};
  if (!form.recipientName.trim()) errors.recipientName = "Введіть ім'я отримувача";
  if (!EMAIL_RE.test(form.recipientEmail.trim())) errors.recipientEmail = 'Невірний формат email';
  const amount = Number(form.amount);
  if (!amount || amount < GIFT_MIN || amount > GIFT_MAX) errors.amount = `Від ${GIFT_MIN} до ${GIFT_MAX} грн`;
  if (!form.sendDate) errors.sendDate = 'Оберіть дату';
  else if (form.sendDate < today()) errors.sendDate = 'Дата не може бути в минулому';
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

// /gift-cards — choose a design, fill in the recipient and pay (Figma section "certificate").
export default function GiftCardsPage() {
  const loggedIn = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [design, setDesign] = useState(GIFT_DESIGNS[0].id);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);

  const update = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    setErrors((errs) => ({ ...errs, [name]: undefined }));
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (!loggedIn) {
      navigate('/sign-in', { state: { from: location.pathname } });
      return;
    }

    setSending(true);
    setServerError('');
    try {
      const card = await createGiftCard({
        recipientName: form.recipientName.trim(),
        recipientEmail: form.recipientEmail.trim(),
        amount: Number(form.amount),
        design,
        message: form.message.trim() || null,
        sendDate: form.sendDate,
      });
      if (card?.paymentUrl) {
        window.location.assign(card.paymentUrl);
        return;
      }
      setDone(card ?? {});
      setForm(EMPTY);
    } catch (err) {
      setServerError(
        err.status === 404 || err.status === 405
          ? 'Оформлення подарункових карток ще не підключене на сервері. Спробуйте пізніше.'
          : err.message
      );
    } finally {
      setSending(false);
    }
  };

  const current = giftDesign(design);
  const activeIndex = GIFT_DESIGNS.findIndex((d) => d.id === design);

  return (
    <div className="gift-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Навігація">
          <Link to="/">Головна</Link>
          <ChevronRight size={14} />
          <span aria-current="page">Подарункові картки</span>
        </nav>
        <h1 className="page-title gift-title">Подарункові картки</h1>
        <p className="gift-intro">
          Подарунковий сертифікат ЧитаYou — це готовий привід подарувати комусь нові історії. Він чудово підходить для дня
          народження, свята, подяки чи просто як знак уваги без приводу. Не потрібно вгадувати жанр або перевіряти, чи вже
          прочитана книга — отримувач сам обере те, що відгукнеться найбільше.
        </p>

        <div className="gift-layout">
          <section className="gift-preview" aria-label="Дизайн сертифікату">
            <div className="gift-card-image">
              <img src={assetUrl(current.image)} alt={`Подарунковий сертифікат, дизайн «${current.label}»`} />
              {form.amount && Number(form.amount) >= GIFT_MIN && (
                <span className="gift-card-amount">{Number(form.amount).toLocaleString('uk-UA')} грн</span>
              )}
            </div>
            <p className="gift-designs-label">Дизайн сертифікату:</p>
            <div className="gift-designs" role="radiogroup" aria-label="Дизайн сертифікату">
              {GIFT_DESIGNS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  role="radio"
                  aria-checked={d.id === design}
                  aria-label={d.label}
                  className={`gift-design${d.id === design ? ' is-active' : ''}`}
                  onClick={() => setDesign(d.id)}
                >
                  <img src={assetUrl(d.image)} alt="" loading="lazy" />
                </button>
              ))}
            </div>
            <div className="gift-designs-progress" aria-hidden="true">
              <span style={{ width: `${((activeIndex + 1) / GIFT_DESIGNS.length) * 100}%` }} />
            </div>
          </section>

          <form className="account-card gift-form" onSubmit={handleSubmit} noValidate>
            <h2 className="gift-form-title">Оформити сертифікат</h2>
            <div className="checkout-grid">
              <Field label="Введіть ім'я отримувача" error={errors.recipientName}>
                <input placeholder="Ім'я" value={form.recipientName} onChange={update('recipientName')} />
              </Field>
              <Field label="Email отримувача" error={errors.recipientEmail}>
                <input
                  type="email"
                  placeholder="example1@gmail.com"
                  value={form.recipientEmail}
                  onChange={update('recipientEmail')}
                />
              </Field>
              <Field label="Введіть суму номіналу" error={errors.amount}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={GIFT_MIN}
                  max={GIFT_MAX}
                  step="50"
                  placeholder="Сума"
                  value={form.amount}
                  onChange={update('amount')}
                />
              </Field>
              <Field label="Дата відправлення" error={errors.sendDate}>
                <span className="date-input">
                  <input type="date" min={today()} value={form.sendDate} onChange={update('sendDate')} />
                  <CalendarIcon />
                </span>
              </Field>
            </div>
            <label className="checkout-field gift-message">
              <span>Текст для привітання</span>
              <textarea rows={3} maxLength={500} placeholder="Ваше привітання" value={form.message} onChange={update('message')} />
            </label>
            {serverError && (
              <p className="form-status form-status--error" role="alert">
                {serverError}
              </p>
            )}
            <button type="submit" className="btn-accent btn-block gift-pay" disabled={sending}>
              {sending ? 'Оформлюємо…' : 'Оплатити'}
            </button>
            {!loggedIn && <p className="gift-hint">Щоб оформити сертифікат, увійдіть в акаунт.</p>}
          </form>
        </div>

        <section className="gift-rules">
          <h2>Важливо знати!</h2>
          <ul>
            {GIFT_RULES.map((rule) => (
              <li key={rule.title} className="account-card">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {RULE_ICONS[rule.icon]}
                </svg>
                <h3>{rule.title}</h3>
                <p>{rule.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {done && (
        <Modal label="Сертифікат оформлено" onClose={() => setDone(null)}>
          <div className="modal-thanks">
            <LogoMark width={56} withText={false} className="modal-logo" />
            <h2 className="auth-title auth-title--upper">Дякуємо!</h2>
            <p className="auth-subtitle auth-subtitle--small">
              Сертифікат {done.code ? <strong>{done.code}</strong> : null} оформлено. Його видно в особистому кабінеті.
            </p>
            <Link to="/profile/gift-cards" className="btn">
              До моїх карток
            </Link>
          </div>
        </Modal>
      )}
    </div>
  );
}
