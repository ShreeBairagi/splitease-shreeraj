// Logo and name shown at the top of the signed-out screens (login and register).
export default function AuthBrand() {
  return (
    <div className="login__brand">
      <span className="login__logo">
        <img src="assets/logo.svg" alt="" width="18" height="18" />
      </span>
      <span className="login__brand-name">SplitEasy.</span>
    </div>
  );
}
