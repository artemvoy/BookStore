import { Navigate, Route, Routes } from 'react-router-dom';
import ShopLayout from './components/layout/ShopLayout.jsx';
import Home from './pages/Home.jsx';
import Catalog from './pages/Catalog.jsx';
import BookPage from './pages/BookPage.jsx';
import AuthorPage from './pages/AuthorPage.jsx';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import OrderSuccess from './pages/OrderSuccess.jsx';
import AccountLayout from './pages/account/AccountLayout.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import GiftCardsPage from './pages/GiftCardsPage.jsx';
import AuthorsPage from './pages/AuthorsPage.jsx';
import GiftCardsSection from './pages/account/GiftCardsSection.jsx';
import { PaymentCancel, PaymentSuccess } from './pages/PaymentResult.jsx';
import { FEATURES } from './features.js';
import { PromotionPage, PromotionsList } from './pages/PromotionsPage.jsx';
import MyData from './pages/account/MyData.jsx';
import OrdersSection from './pages/account/OrdersSection.jsx';
import AddressesSection from './pages/account/AddressesSection.jsx';
import EmptySection from './pages/account/EmptySection.jsx';
import Admin from './pages/admin/Admin.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import ConfirmEmail from './pages/ConfirmEmail.jsx';
import SignIn from './pages/SignIn.jsx';
import SignUp from './pages/SignUp.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<ShopLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/catalog/:slug" element={<Catalog />} />
        <Route path="/promotions" element={<PromotionsList />} />
        <Route path="/promotions/:slug" element={<PromotionPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        {FEATURES.giftCards && <Route path="/gift-cards" element={<GiftCardsPage />} />}
        <Route path="/authors" element={<AuthorsPage />} />
        <Route path="/payment/success" element={<PaymentSuccess />} />
        <Route path="/payment/cancel" element={<PaymentCancel />} />
        <Route path="/book/:id" element={<BookPage />} />
        <Route path="/author/:id" element={<AuthorPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order/:id" element={<OrderSuccess />} />
        <Route path="/profile" element={<AccountLayout />}>
          <Route index element={<MyData />} />
          <Route path="addresses" element={<AddressesSection />} />
          <Route path="orders" element={<OrdersSection />} />
          {FEATURES.ebooks && (
            <Route
              path="ebooks"
              element={<EmptySection title="Електронні книги" text="У вас ще немає електронних книг. Придбані е-книги з'являться тут." />}
            />
          )}
          {FEATURES.giftCards && <Route path="gift-cards" element={<GiftCardsSection />} />}
        </Route>
        <Route path="/admin" element={<Admin />} />
      </Route>
      <Route path="/sign-in" element={<SignIn />} />
      <Route path="/sign-up" element={<SignUp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/confirm-email" element={<ConfirmEmail />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
