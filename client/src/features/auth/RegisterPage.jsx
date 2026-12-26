import './auth.css';
import { useApp } from '../../app/AppContext.jsx';
import AuthBrand from './AuthBrand.jsx';
import RegisterForm from './RegisterForm.jsx';

// Signed-out "Create your account" screen at #/register. Same look as the sign-in screen.
export default function RegisterPage() {
  const { signIn, notice, setNotice, navigate } = useApp();

  const handleRegistered = user => {
    signIn(user);
    navigate('/');
  };

  return (
    <main className="login">
      <div className="login__welcome">
        <AuthBrand />
        <div className="login__intro login__intro--long">
          <h1>Create your SplitEasy account</h1>
          <p>Start tracking and settling shared expenses in seconds.</p>
        </div>
      </div>

      <section className="login__panel" aria-label="Create account">
        {notice && (
          <p className="login__notice" role="alert">
            {notice}
          </p>
        )}
        <RegisterForm onRegistered={handleRegistered} />
        <p className="login__switch">
          <span>Already have an account?</span>
          <button
            type="button"
            onClick={() => {
              setNotice('');
              navigate('/login');
            }}
          >
            Sign in
          </button>
        </p>
      </section>
    </main>
  );
}
