// Delivery methods shared by checkout and the saved addresses in the cabinet.
// `detail` names the second field: branch number, parcel locker, postcode or street address.
export const DELIVERY = [
  { id: 'np-branch', label: 'Нова пошта (відділення)', detail: 'Номер відділення', detailShort: 'Адреса відділення', placeholder: 'Наприклад, 12', free: true },
  { id: 'np-locker', label: 'Нова пошта (поштомат)', detail: 'Номер поштомату', detailShort: 'Адреса поштомату', placeholder: 'Наприклад, 5341' },
  { id: 'np-courier', label: "Нова пошта (кур'єр)", detail: 'Адреса', detailShort: 'Адреса', placeholder: 'Вулиця, будинок, квартира' },
  { id: 'up-branch', label: 'Укрпошта (відділення)', detail: 'Індекс відділення', detailShort: 'Індекс відділення', placeholder: 'Наприклад, 01001' },
  { id: 'up-courier', label: "Укрпошта (кур'єр)", detail: 'Адреса', detailShort: 'Адреса', placeholder: 'Вулиця, будинок, квартира' },
];

export const deliveryById = (id) => DELIVERY.find((d) => d.id === id) ?? DELIVERY[0];

export const CITIES = [
  'Київ',
  'Львів',
  'Харків',
  'Одеса',
  'Дніпро',
  'Запоріжжя',
  'Вінниця',
  'Івано-Франківськ',
  'Житомир',
  'Полтава',
  'Тернопіль',
  'Ужгород',
  'Хмельницький',
  'Черкаси',
  'Чернівці',
  'Чернігів',
];
