import { addToCart, getOrders } from './api.js';

// The order as the server has it now (there is no GET /orders/{id}, so it is picked from the list).
export async function fetchOrder(orderId) {
  const orders = await getOrders();
  return orders.find((o) => String(o.id) === String(orderId)) ?? null;
}

// Statuses after which the money is taken.
export const isPaid = (status) => ['Paid', 'Shipped', 'Delivered', 'Completed'].includes(status);

// Puts an order's books back into the cart to buy them again. Books that ran out in the meantime
// are skipped and returned with the server's reason, so the page can say what did not fit.
export async function reorder(order) {
  const skipped = [];
  for (const item of order.items) {
    try {
      await addToCart(item.bookId, item.quantity);
    } catch (err) {
      const left = err.data?.availableStock;
      if (err.data?.code === 'INSUFFICIENT_STOCK' && left > 0) {
        // Take what is left instead of nothing.
        try {
          await addToCart(item.bookId, Math.min(left, item.quantity));
          skipped.push(`«${item.bookTitle}»: доступно лише ${left} шт.`);
          continue;
        } catch {
          // fall through to "not added"
        }
      }
      skipped.push(`«${item.bookTitle}»: ${err.data?.code === 'INSUFFICIENT_STOCK' ? 'немає в наявності' : err.message}`);
    }
  }
  return skipped;
}

// "до 14:35" for the payment deadline.
export const formatTime = (iso) => {
  if (!iso) return '';
  const date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
  return date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
};
