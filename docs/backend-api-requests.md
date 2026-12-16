# Що фронтенд чекає від бекенду

Фронтенд для цих сторінок уже готовий. Поки бекенд цього не вміє, сторінки показують зрозуміле повідомлення замість помилки.

## 1. Телефон і дата народження в профілі («Мої дані»)

`GET /api/account/me` — додати у відповідь:

```json
{ "phone": "+380501234567", "birthDate": "2000-05-17" }
```

`PUT /api/account/me` — приймати ці поля разом з `firstName` і `lastName`:

```json
{ "firstName": "Оля", "lastName": "Коваль", "phone": "+380501234567", "birthDate": "2000-05-17" }
```

- `phone`: формат `+380XXXXXXXXX` (9 цифр після +380) або `null`.
- `birthDate`: `yyyy-MM-dd`, не в майбутньому, або `null`.

Після збереження фронтенд знову читає `GET /api/account/me`. Якщо полів там немає, користувач бачить: «Ім'я збережено, але телефон і дату народження сервер поки не зберігає».

## 2. Подарункові сертифікати (сторінка `/gift-cards` і розділ кабінету)

`POST /api/gift-cards` (потрібна авторизація):

```json
{
  "recipientName": "Оля",
  "recipientEmail": "olya@example.com",
  "amount": 500,
  "design": "navy",
  "message": "З днем народження!",
  "sendDate": "2026-12-20"
}
```

- `amount`: від 100 до 10000 грн.
- `design`: одне з `beige`, `green`, `navy`, `burgundy`, `rose`.
- `message`: необов'язкове, до 500 символів.
- `sendDate`: не раніше сьогодні.

Відповідь:

```json
{ "id": 1, "code": "GIFT-AB12CD", "amount": 500, "status": "AwaitingPayment", "paymentUrl": "https://checkout.stripe.com/..." }
```

Якщо є `paymentUrl`, фронтенд переводить користувача туди, як після оформлення замовлення. Якщо `paymentUrl` немає, показує вікно «Дякуємо! Сертифікат оформлено».

`GET /api/gift-cards` — сертифікати поточного користувача:

```json
[{ "id": 1, "code": "GIFT-AB12CD", "recipientName": "Оля", "recipientEmail": "olya@example.com",
   "amount": 500, "design": "navy", "message": "...", "sendDate": "2026-12-20",
   "status": "Active", "expiresAt": "2027-12-14T00:00:00Z" }]
```

Статуси, які фронтенд уже перекладає: `AwaitingPayment`, `Active`, `Used`, `Expired`. Термін дії за макетом — 12 місяців.

## 3. Stripe (уже є на бекенді, фронтенд підключено)

- Після `POST /api/orders/checkout` фронтенд переходить на `paymentUrl`.
- `/payment/success?orderId=…&session_id=…` викликає `POST /api/orders/{id}/confirm-payment { sessionId }` і відкриває сторінку замовлення.
- `/payment/cancel?orderId=…` пропонує перейти до замовлення або скасувати його (`POST /api/orders/{id}/cancel`).
- У кабінеті для замовлень у статусі `Pending` є кнопка «Скасувати».
- Для цього в `appsettings` має бути `FrontendUrl` (локально `http://localhost:5173`).

Зауваження: у `appsettings.json` в `Stripe:WebhookSecret` зараз записаний ключ `pk_test_...`. Це публічний ключ, а не webhook secret (`whsec_...`), тому перевірка підпису webhook не пройде. `SecretKey` порожній, тож checkout локально впаде на створенні сесії Stripe.

## 4. Роль Author

Фронтенд підключено: автор бачить «Мої книги» (`GET /api/books/my`) і може додавати, змінювати та видаляти свої книги без поля «Автор». Два побажання:

- Немає списку користувачів, тому адмін не може призначити роль із сайту: потрібен їхній `id`. Допоміг би `GET /api/account/users?search=email` → `[{ id, email, firstName, lastName, role }]`. Тоді в адмінці можна зробити вкладку «Користувачі».
- `SetUserRole` створює профіль автора з `FirstName`/`LastName` користувача. Якщо ім'я не заповнене, у `GET /api/authors` з'являється автор із порожнім ім'ям. Фронтенд таких приховує, але краще не створювати профіль без імені або просити ім'я.
- Роль записана в JWT, тому після зміни ролі користувач має вийти й увійти знову.
