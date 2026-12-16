// Gift card designs from the Figma section "certificate" (images in public/gift-cards).
export const GIFT_DESIGNS = [
  { id: 'beige', label: 'Світлий', image: '/gift-cards/beige.jpg' },
  { id: 'green', label: 'Зелений', image: '/gift-cards/green.jpg' },
  { id: 'navy', label: 'Синій', image: '/gift-cards/navy.jpg' },
  { id: 'burgundy', label: 'Бордовий', image: '/gift-cards/burgundy.jpg' },
  { id: 'rose', label: 'Рожевий', image: '/gift-cards/rose.jpg' },
];

export const giftDesign = (id) => GIFT_DESIGNS.find((d) => d.id === id) ?? GIFT_DESIGNS[0];

export const GIFT_MIN = 100;
export const GIFT_MAX = 10000;

// "Важливо знати!" cards
export const GIFT_RULES = [
  { icon: 'bag', title: 'Діє на весь асортимент', text: 'Сертифікатом можна оплатити будь-які товари на сайті.' },
  {
    icon: 'wallet',
    title: 'Залишок не зберігається',
    text: 'Якщо сума покупки менша за номінал, залишок не можна використати в наступних замовленнях.',
  },
  { icon: 'cash', title: 'Без обміну на гроші', text: 'Сертифікат не підлягає обміну на грошовий еквівалент.' },
  { icon: 'calendar', title: 'Термін дії', text: 'Сертифікат дійсний з моменту придбання 12 місяців.' },
];

export const GIFT_STATUS = {
  AwaitingPayment: 'Очікує оплати',
  Active: 'Активний',
  Used: 'Використаний',
  Expired: 'Термін дії минув',
};
