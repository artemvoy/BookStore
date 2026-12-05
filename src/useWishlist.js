import { useEffect, useState } from 'react';

// "Список бажань": ids of liked books, kept in this browser (the backend has no favourites yet).
// Every heart on the page reads the same list and updates together via the 'wishlist-change' event.
const KEY = 'wishlist';

function readIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

function writeIds(ids) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Without storage the heart still toggles for this page view.
  }
  window.dispatchEvent(new Event('wishlist-change'));
}

export function toggleWishlist(id) {
  const ids = readIds();
  writeIds(ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids]);
}

export default function useWishlist() {
  const [ids, setIds] = useState(readIds);

  useEffect(() => {
    const sync = () => setIds(readIds());
    window.addEventListener('wishlist-change', sync);
    // Another tab changed the list
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('wishlist-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { ids, has: (id) => ids.includes(id), toggle: toggleWishlist };
}
