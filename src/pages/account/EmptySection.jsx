import { Link } from 'react-router-dom';

// Sections the backend has no data for yet (e-books, gift cards): the mockups' empty state.
export default function EmptySection({ title, text }) {
  return (
    <section className="account-card account-panel">
      <header className="account-panel-head">
        <h2>{title}</h2>
        <Link to="/catalog" className="btn-accent">
          За покупками
        </Link>
      </header>
      <p className="account-empty">{text}</p>
    </section>
  );
}
