import { useEffect, useState } from 'react';
import { createAddress, deleteAddress, getAddresses, setDefaultAddress, updateAddress } from '../../api.js';
import Modal from '../../components/Modal.jsx';
import { CloseIcon, EditIcon } from '../../components/icons.jsx';
import { CITIES, DELIVERY, deliveryById } from '../../delivery.js';

const EMPTY = { method: DELIVERY[0].id, city: '', detail: '' };

// "Додати адресу" / "Змінити адресу": delivery method, city and the method's own detail field.
function AddressDialog({ address, onSaved, onClose }) {
  const [form, setForm] = useState(address ? { method: address.method, city: address.city, detail: address.detail } : EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const method = deliveryById(form.method);
  const filled = form.city.trim() && form.detail.trim();

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!filled) return;
    setSaving(true);
    try {
      const data = { method: form.method, city: form.city.trim(), detail: form.detail.trim() };
      if (address) await updateAddress(address.id, { ...data, isDefault: address.isDefault });
      else await createAddress(data);
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal label={address ? 'Змінити адресу' : 'Додати адресу'} onClose={onClose}>
      <form className="address-dialog" onSubmit={handleSubmit} noValidate>
        <h2>{address ? 'Змінити адресу' : 'Додати адресу'}</h2>
        <p className="address-dialog-hint">Додайте адресу, щоб швидко обирати її під час оформлення замовлення</p>

        <div className="address-dialog-methods" role="radiogroup" aria-label="Спосіб доставки">
          {DELIVERY.map((d) => (
            <label key={d.id} className="radio">
              <input
                type="radio"
                name="address-method"
                checked={form.method === d.id}
                onChange={() => {
                  set('method', d.id);
                  set('detail', '');
                }}
              />
              {d.label}
            </label>
          ))}
        </div>

        <label className="address-dialog-field">
          <span className="visually-hidden">Місто</span>
          <select value={form.city} onChange={(e) => set('city', e.target.value)}>
            <option value="">Виберіть місто</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="address-dialog-field">
          <span className="visually-hidden">{method.detail}</span>
          <input
            value={form.detail}
            placeholder={`${method.detail}: ${method.placeholder.replace('Наприклад, ', '')}`}
            onChange={(e) => set('detail', e.target.value)}
          />
        </label>

        {error && (
          <p className="form-status form-status--error" role="alert">
            {error} Дані у формі збережено — натисніть «{address ? 'Зберегти' : 'Додати'}» ще раз.
          </p>
        )}
        <button type="submit" className="btn" disabled={!filled || saving}>
          {saving ? 'Збереження…' : address ? 'Зберегти' : 'Додати'}
        </button>
      </form>
    </Modal>
  );
}

// "Мої адреси": saved delivery addresses; the default one is preselected at checkout.
export default function AddressesSection() {
  const [addresses, setAddresses] = useState(null);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, address = edit
  const [loadError, setLoadError] = useState('');
  // A failed action keeps what it was, so "Спробувати ще раз" repeats exactly that request.
  const [failed, setFailed] = useState(null); // { text, retry }
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoadError('');
    return getAddresses()
      .then(setAddresses)
      .catch((err) => setLoadError(err.message));
  };

  useEffect(() => {
    load();
  }, []);

  const run = async (what, action) => {
    setFailed(null);
    setBusy(true);
    try {
      await action();
      await load();
    } catch (err) {
      setFailed({ text: `${what}: ${err.message}`, retry: () => run(what, action) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="account-card account-panel">
      <header className="account-panel-head">
        <h2>Адреса доставки</h2>
        <button type="button" className="btn-outline-accent" onClick={() => setEditing({})}>
          Додати нову адресу
        </button>
      </header>

      {failed && (
        <div className="retry-box" role="alert">
          <span>{failed.text}</span>
          <button type="button" disabled={busy} onClick={failed.retry}>
            Спробувати ще раз
          </button>
        </div>
      )}
      {loadError && (
        <div className="retry-box" role="alert">
          <span>Не вдалося завантажити адреси: {loadError}</span>
          <button type="button" onClick={load}>
            Спробувати ще раз
          </button>
        </div>
      )}
      {!addresses && !loadError && <p className="account-empty">Завантаження…</p>}
      {addresses?.length === 0 && (
        <p className="account-empty">Ви ще не додали жодної адреси. Додайте її, щоб швидше оформлювати замовлення.</p>
      )}

      {addresses?.length > 0 && (
        <>
          <p className="account-hint">
            Виберіть адресу за замовчуванням:
          </p>
          <ul className="address-list">
            {addresses.map((a) => {
              const method = deliveryById(a.method);
              return (
                <li key={a.id} className="address-card">
                  <div className="address-card-head">
                    <label className="radio">
                      <input
                        type="radio"
                        name="default-address"
                        checked={a.isDefault}
                        disabled={busy}
                        onChange={() => run('Не вдалося зробити адресу типовою', () => setDefaultAddress(a.id))}
                      />
                      {method.label}
                    </label>
                    <div className="address-card-actions">
                      <button type="button" className="address-edit" aria-label="Змінити адресу" onClick={() => setEditing(a)}>
                        <EditIcon />
                      </button>
                      <button
                        type="button"
                        className="address-delete"
                        aria-label="Видалити адресу"
                        disabled={busy}
                        onClick={() =>
                          window.confirm('Видалити цю адресу?') &&
                          run('Не вдалося видалити адресу', () => deleteAddress(a.id))
                        }
                      >
                        <CloseIcon size={16} />
                      </button>
                    </div>
                  </div>
                  <dl className="address-card-rows">
                    <div>
                      <dt>Місто:</dt>
                      <dd>{a.city}</dd>
                    </div>
                    <div>
                      <dt>{method.detailShort}:</dt>
                      <dd>{a.detail}</dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {editing && (
        <AddressDialog
          address={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </section>
  );
}
