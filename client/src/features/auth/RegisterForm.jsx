import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { authApi } from '../../services/auth.js';

const MIN_PASSWORD_LENGTH = 6;

// Checks the sign-up fields; returns an error message, or '' when everything is fine.
function validate({ name, password, confirmPassword }) {
  if (!name.trim()) return 'Enter your full name.';
  if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password !== confirmPassword) return 'The two passwords do not match.';
  return '';
}

// Sign-up form (Figma-style login panel): full name, email, password and confirm password.
// Demo only: the password is checked here but never sent or stored, because the mock API has no
// real login yet. Only the name and email create the demo account.
export default function RegisterForm({ onRegistered }) {
  const { run, busy, setNotice } = useApp();
  const [error, setError] = useState('');

  const handleSubmit = async event => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const problem = validate(form);
    setNotice('');
    setError(problem);
    if (problem) return;

    const result = await run(() => authApi.register({ name: form.name, email: form.email }));
    if (result?.user) onRegistered(result.user);
  };

  return (
    <form className="login-form" onSubmit={handleSubmit} noValidate>
      <label className="login-field">
        <span className="login-field__label">Full name</span>
        <input className="login-field__input" name="name" placeholder="e.g. Yash Sharma" autoComplete="name" required />
      </label>
      <label className="login-field">
        <span className="login-field__label">Email address</span>
        <input
          className="login-field__input"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
      </label>
      <label className="login-field">
        <span className="login-field__label">Password</span>
        <input
          className="login-field__input"
          type="password"
          name="password"
          placeholder="At least 6 characters"
          autoComplete="new-password"
        />
      </label>
      <label className="login-field">
        <span className="login-field__label">Confirm password</span>
        <input
          className="login-field__input"
          type="password"
          name="confirmPassword"
          placeholder="Re-enter password"
          autoComplete="new-password"
        />
      </label>
      {error && (
        <p className="login__notice" role="alert">
          {error}
        </p>
      )}
      <button className="login-form__submit" type="submit" disabled={busy}>
        Create account
      </button>
      <p className="login-field__hint">Demo only: passwords are not stored and no email is sent.</p>
    </form>
  );
}
