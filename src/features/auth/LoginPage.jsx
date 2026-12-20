import './auth.css';
import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import DemoAccounts from './DemoAccounts.jsx';
import LoginForm from './LoginForm.jsx';

// Signed-out screen (Figma "Login"): brand, welcome text and the sign-in panel.
// There is no real password check: demo accounts and any existing email can sign in.
export default function LoginPage() {
  const { data, signIn, notice, setNotice } = useApp();
  const [registering, setRegistering] = useState(false);

  const toggleMode = () => {
    setNotice('');
    setRegistering(value => !value);
  };

  return (
    <main className="login">
      <div className="login__welcome">
        <div className="login__brand">
          <span className="login__logo">
            <img src="assets/logo.svg" alt="" width="18" height="18" />
          </span>
          <span className="login__brand-name">SplitEasy.</span>
        </div>
        <div className="login__intro">
          <h1>{registering ? 'Create account' : 'Welcome back'}</h1>
          <p>
            {registering
              ? 'Create a demo account. No email is sent.'
              : 'Sign in or try SplitEasy with a demo account.'}
          </p>
        </div>
      </div>

      <section className="login__panel" aria-label={registering ? 'Create account' : 'Sign in'}>
        {!registering && <DemoAccounts users={data.users} onPick={signIn} />}
        {!registering && (
          <div className="login__divider">
            <span>or sign in with email</span>
          </div>
        )}
        {notice && (
          <p className="login__notice" role="alert">
            {notice}
          </p>
        )}
        <LoginForm registering={registering} onSignedIn={signIn} />
        <p className="login__switch">
          <span>{registering ? 'Already have an account?' : 'New to SplitEasy?'}</span>
          <button type="button" onClick={toggleMode}>
            {registering ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </section>
    </main>
  );
}
