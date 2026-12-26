import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { authApi } from '../../services/auth.js';

// Email sign-in. The password field is part of the Figma design but is never checked.
export default function LoginForm({ onSignedIn }) {
  const { run, busy, setNotice } = useApp();
  const [forgotShown, setForgotShown] = useState(false);

  const handleSubmit = async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email'));
    const result = await run(() => authApi.login(email));
    if (result?.user) onSignedIn(result.user);
  };

  return (
    <form className="login-form" onSubmit={handleSubmit}>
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
      <div className="login-field">
        <div className="login-field__row">
          <label className="login-field__label" htmlFor="login-password">
            Password
          </label>
          <button
            type="button"
            className="login-field__link"
            onClick={() => {
              setNotice('');
              setForgotShown(value => !value);
            }}
          >
            Forgot password?
          </button>
        </div>
        <input
          id="login-password"
          className="login-field__input"
          type="password"
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
        />
        {forgotShown && <p className="login-field__hint">Demo only: any password works. Passwords are not stored.</p>}
      </div>
      <button className="login-form__submit" type="submit" disabled={busy}>
        Sign in
      </button>
    </form>
  );
}
