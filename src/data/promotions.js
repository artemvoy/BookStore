// Promotions from the Figma section "promotion": the /promotions list (frame "8") and each promotion's page.
// `text` is the card text and the intro above the book list on the promotion's own page; **…** marks bold.
// The backend has no promotions yet, so every promotion page lists the whole catalog.
export const PROMOTIONS = [
  {
    slug: 'preorder',
    title: 'Передзамовлення — це підтримка української книги!',
    image: '/promotions/preorder.jpg',
    text:
      'Оформлюючи передзамовлення в **ЧитаYou**, ви безпосередньо підтримуєте українське книговидання та допомагаєте авторам і видавцям впевнено планувати й швидше випускати нові наклади. Для вас це можливість забронювати найочікуваніші новинки ще на етапі підготовки, отримати їх одними з перших після виходу з друку, скористатися спеціальними умовами та накопичити ще більше бонусів — зокрема й **x2 YOUкоїнів** на акційні позиції. Обирайте книги з добірки та ставайте частиною спільноти, яка щодня розвиває читання українською.',
  },
  {
    slug: 'winter-gifts',
    title: 'Час маленьких див!',
    image: '/promotions/winter-gifts.jpg',
    text: 'Даруйте історії, створюйте дива та наповнюйте зимові свята книжковою магією разом із «ЧитаYOU»! До 13 грудня',
  },
  {
    slug: 'comics',
    title: 'Всесвіти на кожній сторінці!',
    image: '/promotions/comics.jpg',
    text: 'Від культових всесвітів і графічних романів до аніме та кумедних історій — захопливе читання для справжніх поціновувачів коміксів! До 22 грудня',
  },
  {
    slug: 'ebooks-restore',
    title: 'Книжки можна знищити. Історії — ні!',
    image: '/promotions/ebooks-restore.jpg',
    text: 'Купуйте електронні книжки та підтримуйте відновлення української книги',
  },
  {
    slug: 'ebooks-sale',
    title: 'Книжковий світ у твоїй кишені',
    image: '/promotions/ebooks-sale.jpg',
    text: 'До -30% на детективи, романи, фентезі, світові бестселери та книжкову класику в електронному форматі! До 22 грудня',
  },
];

export const promotionBySlug = (slug) => PROMOTIONS.find((p) => p.slug === slug);
