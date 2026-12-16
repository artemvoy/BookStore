import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate, useOutletContext } from 'react-router-dom';
import { coinsFor, getOrders, getProfile, logout } from '../../api.js';
import Modal from '../../components/Modal.jsx';
import {
  BookIcon,
  ChevronRight,
  GiftIcon,
  PinIcon,
  TruckIcon,
  UserIcon,
} from '../../components/icons.jsx';
import useAuth from '../../useAuth.js';
import { FEATURES } from '../../features.js';

const MENU = [
  { to: '/profile', label: 'Мої дані', Icon: UserIcon, end: true },
  { to: '/profile/addresses', label: 'Мої адреси', Icon: PinIcon },
  { to: '/profile/orders', label: 'Замовлення', Icon: TruckIcon },
  FEATURES.ebooks && { to: '/profile/ebooks', label: 'Електронні книги', Icon: BookIcon },
  FEATURES.giftCards && { to: '/profile/gift-cards', label: 'Подарункові картки', Icon: GiftIcon },
].filter(Boolean);

// Bonus balance: every ordered book earns coinsFor(1); cancelled orders earn nothing.
const balanceOf = (orders) =>
  orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + coinsFor(o.items.reduce((n, i) => n + i.quantity, 0)), 0);

function LogoutDialog({ onClose }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const handleLogout = async () => {
    setBusy(true);
    await logout().catch(() => {});
    navigate('/');
  };

  return (
    <Modal label="Вихід з акаунту" onClose={onClose}>
      <div className="logout-dialog">
        <h2>Ви впевнені, що хочете вийти з акаунту?</h2>
        <div className="logout-dialog-actions">
          <button type="button" className="btn-accent" disabled={busy} onClick={handleLogout}>
            Вийти
          </button>
          <button type="button" className="btn-outline-accent" onClick={onClose}>
            Скасувати
          </button>
        </div>
      </div>
    </Modal>
  );
}

// Personal cabinet: profile card and menu on the left, the chosen section (nested route) on the right.
// The sections get { profile, setProfile, orders, reloadOrders, askLogout } through the outlet context;
// "Вийти" lives in the "Дані користувача" panel header, as in the mockup.
export default function AccountLayout() {
  // Cart helpers from ShopLayout (addToCart, refreshCart) for sections that change the cart.
  const shop = useOutletContext();
  const loggedIn = useAuth();
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [leaving, setLeaving] = useState(false);

  const reloadOrders = () =>
    getOrders()
      .then(setOrders)
      .catch(() => setOrders([]));

  useEffect(() => {
    if (!loggedIn) return;
    getProfile()
      .then(setProfile)
      .catch((err) => setError(err.message));
    reloadOrders();
  }, [loggedIn]);

  if (!loggedIn) return <Navigate to="/sign-in" replace state={{ from: window.location.pathname }} />;

  const name = [profile?.lastName, profile?.firstName].filter(Boolean).join(' ') || profile?.email;

  return (
    <div className="account-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Навігація">
          <Link to="/">Головна</Link>
          <ChevronRight size={14} />
          <span aria-current="page">Особистий кабінет</span>
        </nav>
        <h1 className="page-title account-title">Особистий кабінет</h1>

        {error && <p className="catalog-empty">{error}</p>}
        {!profile && !error && <p className="catalog-empty">Завантаження…</p>}
        {profile && (
          <div className="account-layout">
            <aside className="account-side">
              <div className="account-card account-user">
                <div className="account-user-row">
                  {profile.avatarUrl ? (
                    <img className="account-user-avatar" src={profile.avatarUrl} alt="" />
                  ) : (
                    <span className="account-user-avatar account-user-avatar--icon" aria-hidden="true">
                      <UserIcon size={18} />
                    </span>
                  )}
                  <span className="account-user-name">{name}</span>
                </div>
                {FEATURES.bonuses && (
                  <p className="account-coins">
                    <span>На вашому рахунку:</span>
                    <strong>{orders ? balanceOf(orders) : '…'} YOUкоїнів</strong>
                  </p>
                )}
              </div>

              <nav className="account-card account-menu" aria-label="Розділи кабінету">
                {MENU.map(({ to, label, Icon, end }) => (
                  <NavLink key={to} to={to} end={end} className="account-menu-item">
                    <Icon />
                    {label}
                  </NavLink>
                ))}
                {(profile.isAdmin || profile.isAuthor) && (
                  <Link to="/admin" className="account-menu-item">
                    <span className="account-menu-admin" aria-hidden="true">
                      ★
                    </span>
                    {profile.isAdmin ? 'Адміністрування' : 'Мої книги'}
                  </Link>
                )}
              </nav>
            </aside>

            <div className="account-content">
              <Outlet
                context={{ ...shop, profile, setProfile, orders, reloadOrders, askLogout: () => setLeaving(true) }}
              />
            </div>
          </div>
        )}
      </div>
      {leaving && <LogoutDialog onClose={() => setLeaving(false)} />}
    </div>
  );
}
