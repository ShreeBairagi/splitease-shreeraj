import { useApp } from '../../app/AppContext.jsx';
import './settlements.css';

// Frame of the payment screens (pay, track, confirm): a small app bar with "‹ Settle Up" and the
// signed-in person's name, the page body, and an action area at the bottom.
//   eyebrow / title / text   the heading block
//   actions                  buttons shown at the bottom of the screen
export default function FlowScreen({ eyebrow, title, text, children, actions }) {
  const { me, navigate, setProfileOpen } = useApp();

  return (
    <div className="settle-flow">
      <header className="settle-flow__bar">
        <div className="settle-flow__bar-inner">
          <button className="settle-flow__back" onClick={() => navigate('/settle')}>
            <span aria-hidden="true">‹</span>
            Settle Up
          </button>
          <button className="settle-flow__user" onClick={() => setProfileOpen(true)} aria-label="Open profile">
            {me.name}
          </button>
        </div>
      </header>
      <main className="settle-flow__body">
        <div>
          <p className="settle-eyebrow">{eyebrow}</p>
          <h1 className="settle-flow__title">{title}</h1>
          {text && <p className="settle-flow__text">{text}</p>}
        </div>
        {children}
      </main>
      <div className="settle-flow__actions">{actions}</div>
    </div>
  );
}

// A white-on-dark card with a heading, used for "Your balance", "Payment amount", ...
export function FlowCard({ title, children }) {
  return (
    <section className="settle-flow__card">
      <h2 className="settle-flow__card-title">{title}</h2>
      {children}
    </section>
  );
}

// "Your share ........ ₹1,000". `tone="done"` colours the value green.
export function FlowLine({ label, value, tone = '' }) {
  return (
    <div className="settle-flow__line">
      <span>{label}</span>
      <strong className={tone ? `is-${tone}` : ''}>{value}</strong>
    </div>
  );
}

export const FlowDivider = () => <div className="settle-flow__divider" />;
