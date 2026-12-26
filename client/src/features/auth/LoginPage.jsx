import './auth.css';
import { useApp } from '../../app/AppContext.jsx';
import AuthBrand from './AuthBrand.jsx';
import DemoAccounts from './DemoAccounts.jsx';
import LoginForm from './LoginForm.jsx';

// Signed-out screen (Figma "Login"): brand, welcome text and the sign-in panel.
// There is no real password check: demo accounts and any existing email can sign in.
export default function LoginPage() {
  const { data, signIn, notice, setNotice, navigate } = useApp();

  return (
    <main className="login">
      <div className="login__welcome">
        <AuthBrand />
        <div className="login__intro">
          <h1>Welcome back</h1>
          <p>Sign in or try SplitEasy with a demo account.</p>
        </div>
      </div>

      <section className="login__panel" aria-label="Sign in">
        <DemoAccounts users={data.users} onPick={signIn} />
        <div className="login__divider">
          <span>or sign in with email</span>
        </div>
        {notice && (
          <p className="login__notice" role="alert">
            {notice}
          </p>
        )}
        <LoginForm onSignedIn={signIn} />
        <p className="login__switch">
          <span>New to SplitEasy?</span>
          <button
            type="button"
            onClick={() => {
              setNotice('');
              navigate('/register');
            }}
          >
            Create an account
          </button>
        </p>
      </section>
    </main>
  );
}
