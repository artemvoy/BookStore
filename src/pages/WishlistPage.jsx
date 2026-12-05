import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBook } from '../api.js';
import assetUrl from '../assetUrl.js';
import BookCard from '../components/BookCard.jsx';
import { ChevronRight } from '../components/icons.jsx';
import useWishlist from '../useWishlist.js';

// "Список бажань": the books liked with a heart, newest first.
export default function WishlistPage() {
  const { ids } = useWishlist();
  // Loaded books by id; books deleted from the catalog are simply left out.
  const [books, setBooks] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const missing = ids.filter((id) => !(id in books));
    if (missing.length === 0) {
      setLoading(false);
      return undefined;
    }
    Promise.all(missing.map((id) => getBook(id).catch(() => null))).then((found) => {
      if (!alive) return;
      setBooks((prev) => {
        const next = { ...prev };
        missing.forEach((id, i) => {
          next[id] = found[i];
        });
        return next;
      });
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [ids]);

  const list = ids.map((id) => books[id]).filter(Boolean);

  return (
    <div className="wishlist-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Навігація">
          <Link to="/">Головна</Link>
          <ChevronRight size={14} />
          <span aria-current="page">Список бажань</span>
        </nav>
        <h1 className="page-title wishlist-title">Список бажань</h1>

        {loading && ids.length > 0 && list.length === 0 ? (
          <p className="catalog-empty">Завантаження…</p>
        ) : list.length === 0 ? (
          <div className="wishlist-empty">
            <img src={assetUrl('/illustrations/empty-wishlist.png')} alt="" width="196" height="163" />
            <p>Збережених книг поки немає</p>
            <Link to="/catalog" className="btn-accent">
              До каталогу
            </Link>
          </div>
        ) : (
          <div className="book-row wishlist-grid">
            {list.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
