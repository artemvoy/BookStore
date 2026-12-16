import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { changePassword, deleteAvatar, getProfile, updateProfile, uploadAvatar } from '../../api.js';
import TextField from '../../components/TextField.jsx';
import { CameraIcon, LogoutIcon } from '../../components/icons.jsx';
import { notifyProfileChange } from '../../useProfile.js';

function Status({ status }) {
  if (!status) return null;
  return (
    <p className={`form-status form-status--${status.type}`} role={status.type === 'error' ? 'alert' : 'status'}>
      {status.text}
    </p>
  );
}

const MAX_AVATAR = 5 * 1024 * 1024;

// Square photo tile from the mockup: a camera icon until a photo is uploaded; click to choose a file.
function PhotoTile({ profile, onChange }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_AVATAR) {
      setStatus({ type: 'error', text: 'Файл має бути не більшим за 5 МБ' });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const { avatarUrl } = await uploadAvatar(file);
      onChange(avatarUrl);
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    try {
      await deleteAvatar();
      onChange(null);
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="photo-tile-wrap">
      <label className={`photo-tile${busy ? ' is-busy' : ''}`} title="JPG, PNG або WEBP, до 5 МБ">
        {profile.avatarUrl ? <img src={profile.avatarUrl} alt="Ваше фото" /> : <CameraIcon size={26} />}
        <span className="visually-hidden">{profile.avatarUrl ? 'Змінити фото' : 'Додати фото'}</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={handleFile} />
      </label>
      {profile.avatarUrl && (
        <button type="button" className="photo-tile-remove" disabled={busy} onClick={handleRemove}>
          Видалити фото
        </button>
      )}
      <Status status={status} />
    </div>
  );
}

const fromProfile = (p) => ({
  lastName: p.lastName ?? '',
  firstName: p.firstName ?? '',
  phone: (p.phone ?? '').replace(/^\+380/, ''),
  birthDate: p.birthDate ?? '',
});

// "Дані користувача": photo, names, phone and birthday; "Вийти" sits in the panel header as in the mockup.
function PersonalData({ profile, onSaved, onLogout }) {
  const [form, setForm] = useState(() => fromProfile(profile));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const saved = fromProfile(profile);

  const update = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    setErrors((errs) => ({ ...errs, [name]: undefined }));
    setStatus(null);
  };

  const changed = Object.keys(form).some((k) => form[k].trim() !== saved[k]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const digits = form.phone.replace(/\D/g, '');
    const found = {};
    if (digits && digits.length !== 9) found.phone = '9 цифр після +380';
    if (form.birthDate && new Date(form.birthDate) > new Date()) found.birthDate = 'Дата не може бути в майбутньому';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const next = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phone: digits ? `+380${digits}` : null,
      birthDate: form.birthDate || null,
    };
    setSaving(true);
    try {
      await updateProfile(next);
      // Read back what the server kept: phone and birthday need backend support (see api.js).
      const fresh = await getProfile();
      onSaved(fresh);
      notifyProfileChange();
      const lost = (next.phone && fresh.phone !== next.phone) || (next.birthDate && fresh.birthDate !== next.birthDate);
      setStatus(
        lost
          ? { type: 'error', text: "Ім'я збережено, але телефон і дату народження сервер поки не зберігає." }
          : { type: 'ok', text: 'Дані збережено' }
      );
      setForm(fromProfile(fresh));
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="account-card account-panel user-data" onSubmit={handleSubmit} noValidate>
      <header className="account-panel-head">
        <h2>Дані користувача</h2>
        <button type="button" className="user-data-logout" onClick={onLogout}>
          <LogoutIcon />
          Вийти
        </button>
      </header>

      <div className="user-data-body">
        <PhotoTile
          profile={profile}
          onChange={(avatarUrl) => {
            onSaved({ avatarUrl });
            notifyProfileChange();
          }}
        />
        <div className="user-data-fields">
          <label className="checkout-field">
            <span>Прізвище</span>
            <input autoComplete="family-name" placeholder="Прізвище" value={form.lastName} onChange={update('lastName')} />
          </label>
          <label className="checkout-field">
            <span>Ім'я</span>
            <input autoComplete="given-name" placeholder="Ім'я" value={form.firstName} onChange={update('firstName')} />
          </label>
          <label className="checkout-field">
            <span>Email</span>
            <input type="email" value={profile.email} readOnly />
          </label>
          <label className={`checkout-field${errors.phone ? ' has-error' : ''}`}>
            <span>Номер телефону</span>
            <span className="phone-input">
              <span className="phone-flag" aria-hidden="true" />
              <span className="phone-prefix">+380</span>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="XX XXX XX XX"
                maxLength={12}
                value={form.phone}
                onChange={update('phone')}
              />
            </span>
            {errors.phone && <small>{errors.phone}</small>}
          </label>
          <label className={`checkout-field${errors.birthDate ? ' has-error' : ''}`}>
            <span>Дата народження</span>
            <input type="date" max={new Date().toISOString().slice(0, 10)} value={form.birthDate} onChange={update('birthDate')} />
            {errors.birthDate && <small>{errors.birthDate}</small>}
          </label>
        </div>
      </div>

      {(changed || status) && (
        <div className="user-data-actions">
          <Status status={status} />
          {changed && (
            <button type="submit" className="btn-accent" disabled={saving}>
              {saving ? 'Збереження…' : 'Зберегти зміни'}
            </button>
          )}
        </div>
      )}
    </form>
  );
}

const EMPTY_PASSWORDS = { current: '', next: '', confirm: '' };

function PasswordForm() {
  const [form, setForm] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  const update = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    setErrors((errs) => ({ ...errs, [name]: undefined }));
    setStatus(null);
  };

  const filled = Object.values(form).every(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (form.next.length < 8) found.next = 'Пароль має містити щонайменше 8 символів';
    if (form.confirm !== form.next) found.confirm = 'Паролі не співпадають';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await changePassword(form.current, form.next);
      setForm(EMPTY_PASSWORDS);
      setStatus({ type: 'ok', text: 'Пароль змінено' });
    } catch (err) {
      if (err.status === 400) setErrors({ current: 'Поточний пароль невірний' });
      else setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="account-card account-panel password-panel" onSubmit={handleSubmit} noValidate>
      <header className="account-panel-head">
        <h2>Зміна паролю</h2>
      </header>
      <div className="panel-fields">
        <TextField
          label="Поточний пароль"
          type="password"
          autoComplete="current-password"
          value={form.current}
          onChange={update('current')}
          error={errors.current}
        />
        <TextField
          label="Новий пароль"
          type="password"
          autoComplete="new-password"
          value={form.next}
          onChange={update('next')}
          error={errors.next}
        />
        <TextField
          label="Повторіть новий пароль"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={update('confirm')}
          error={errors.confirm}
        />
      </div>
      <Status status={status} />
      <button type="submit" className="btn-primary" disabled={!filled || saving}>
        {saving ? 'Збереження…' : 'Змінити пароль'}
      </button>
    </form>
  );
}

// "Мої дані": photo, name and password.
export default function MyData() {
  const { profile, setProfile, askLogout } = useOutletContext();
  return (
    <div className="account-stack">
      <PersonalData profile={profile} onSaved={(next) => setProfile((p) => ({ ...p, ...next }))} onLogout={askLogout} />
      <PasswordForm />
    </div>
  );
}
