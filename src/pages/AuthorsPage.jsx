import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAuthors } from '../api.js';
import { ChevronRight, SearchIcon } from '../components/icons.jsx';

const ALPHABET = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЮЯ'.split('');
const POPULAR_COUNT = 8;

const fullName = (a) => `${a.firstName} ${a.lastName}`.trim();
const initialOf = (a) => (fullName(a)[0] ?? '#').toUpperCase();

// Photo or the grey silhouette placeholder from the mockup.
function AuthorAvatar({ author, className }) {
  if (author.photoUrl) return <img className={className} src={author.photoUrl} alt="" loading="lazy" />;
  return (
    <span className={`${className} author-avatar-empty`} aria-hidden="true">
      <svg viewBox="0 0 40 40" width="60%" height="60%">
        <circle cx="20" cy="14" r="8" fill="currentColor" />
        <path d="M5 40c0-9 7-15 15-15s15 6 15 15Z" fill="currentColor" />
      </svg>
    </span>
  );
}

// /authors — popular authors, a search box, the Ukrainian alphabet and everyone grouped by first letter.
export default function AuthorsPage() {
  const [authors, setAuthors] = useState(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    getAuthors()
      // A new Author account gets an author profile with the user's name, which may still be empty: skip those.
      .then((list) =>
        setAuthors(list.filter((a) => fullName(a)).sort((a, b) => fullName(a).localeCompare(fullName(b), 'uk')))
      )
      .catch((err) => setError(err.message));
  }, []);

  // Popular: authors with a photo first (as in the mockup row), then the rest.
  const popular = useMemo(
    () => (authors ? [...authors].sort((a, b) => Boolean(b.photoUrl) - Boolean(a.photoUrl)).slice(0, POPULAR_COUNT) : []),
    [authors]
  );

  const groups = useMemo(() => {
    if (!authors) return [];
    const term = query.trim().toLowerCase();
    const map = new Map();
    authors
      .filter((a) => !term || fullName(a).toLowerCase().includes(term))
      .forEach((a) => {
        const letter = initialOf(a);
        if (!map.has(letter)) map.set(letter, []);
        map.get(letter).push(a);
      });
    // Ukrainian letters in alphabet order, then anything else (Latin names, digits).
    return [...map.entries()].sort(([x], [y]) => {
      const ix = ALPHABET.indexOf(x);
      const iy = ALPHABET.indexOf(y);
      if (ix === -1 && iy === -1) return x.localeCompare(y);
      if (ix === -1) return 1;
      if (iy === -1) return -1;
      return ix - iy;
    });
  }, [authors, query]);

  const present = new Set(groups.map(([letter]) => letter));

  const jumpTo = (letter) => document.getElementById(`letter-${letter}`)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="authors-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Навігація">
          <Link to="/">Головна</Link>
          <ChevronRight size={14} />
          <span aria-current="page">Автори</span>
        </nav>
        <h1 className="page-title authors-title">Автори</h1>

        {error && <p className="catalog-empty">{error}</p>}
        {!authors && !error && <p className="catalog-empty">Завантаження…</p>}

        {authors && (
          <>
            {popular.length > 0 && (
              <section className="authors-popular">
                <h2>Популярні автори :</h2>
                <ul>
                  {popular.map((a) => (
                    <li key={a.id}>
                      <Link to={`/author/${a.id}`}>
                        <AuthorAvatar author={a} className="authors-popular-photo" />
                        <span>{fullName(a)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <form
              className="authors-search"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                setQuery(draft);
              }}
            >
              <SearchIcon size={16} />
              <input
                type="search"
                placeholder="Пошук по списку"
                aria-label="Пошук автора"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (!e.target.value) setQuery('');
                }}
              />
              <button type="submit">Знайти</button>
            </form>

            <nav className="authors-alphabet" aria-label="Абетка">
              {ALPHABET.map((letter) => (
                <button key={letter} type="button" disabled={!present.has(letter)} onClick={() => jumpTo(letter)}>
                  {letter}
                </button>
              ))}
            </nav>

            {groups.length === 0 && <p className="catalog-empty">Авторів не знайдено.</p>}
            {groups.map(([letter, list]) => (
              <section key={letter} className="authors-group" id={`letter-${letter}`}>
                <h2>{letter}</h2>
                <ul>
                  {list.map((a) => (
                    <li key={a.id}>
                      <Link to={`/author/${a.id}`}>
                        <AuthorAvatar author={a} className="authors-group-photo" />
                        <span>{fullName(a)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
