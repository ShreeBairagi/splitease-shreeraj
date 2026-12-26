// One-click demo accounts: the first Admin and the first Member, exactly the two cards in Figma.
// The other seeded users (Karan, Neha) are reachable with their email below or "Preview as" in the profile drawer.
export default function DemoAccounts({ users, onPick }) {
  const admin = users.find(user => user.role === 'Admin');
  const member = users.find(user => user.role !== 'Admin');
  const accounts = [admin, member].filter(Boolean);

  return (
    <div className="login-demo">
      <div className="login-demo__intro">
        <h2>One-click demo accounts</h2>
        <p>Explore Goa Trip. No password needed.</p>
      </div>
      <div className="login-demo__grid">
        {accounts.map(user => (
          <button key={user.id} type="button" className="login-demo__card" onClick={() => onPick(user)}>
            <strong>Login as {user.role}</strong>
            <span>{user.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
