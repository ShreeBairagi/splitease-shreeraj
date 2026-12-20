import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';

const icons = { Accommodation: 'category-accommodation.svg', Food: 'category-food.svg', Transport: 'category-transport.svg', Activities: 'category-activities.svg', Miscellaneous: 'category-misc.svg' };
const categories = Object.keys(icons);
const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(Number(value) || 0);
const readLocal = (key, fallback = '') => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const writeLocal = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
const removeLocal = key => { try { localStorage.removeItem(key); } catch {} };
const initials = name => String(name || 'U').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
const datesText = (start, end) => {
  if (!start || !end) return 'Dates to be decided';
  const format = date => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
  return `${format(start)} – ${format(end)}`;
};

export default function App() {
  const [data, setData] = useState(null);
  const [userId, setUserId] = useState(() => readLocal('spliteasy.mock-user'));
  const [view, setView] = useState(() => ['overview','groups','expenses','settlements'].includes(window.location.hash.slice(1)) ? window.location.hash.slice(1) : 'overview');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [expenseQuery, setExpenseQuery] = useState('');
  const [groupQuery, setGroupQuery] = useState('');
  const [activityQuery, setActivityQuery] = useState('');
  const [dark, setDark] = useState(() => readLocal('spliteasy.theme', 'dark') !== 'light');
  const [modal, setModal] = useState('');
  const [editingExpense, setEditingExpense] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => setData(await api.state()), []);
  useEffect(() => { refresh().catch(error => setNotice(error.message)); }, [refresh]);
  useEffect(() => { document.body.classList.toggle('light', !dark); writeLocal('spliteasy.theme', dark ? 'dark' : 'light'); }, [dark]);
  useEffect(() => {
    const fromHash = () => { const target = window.location.hash.slice(1); if (['overview','groups','expenses','settlements','activity'].includes(target)) setView(target); };
    window.addEventListener('popstate', fromHash); window.addEventListener('hashchange', fromHash);
    return () => { window.removeEventListener('popstate', fromHash); window.removeEventListener('hashchange', fromHash); };
  }, []);
  useEffect(() => { if (window.location.hash !== `#${view}`) window.history.pushState({ view }, '', `#${view}`); }, [view]);

  const currentUser = data?.users.find(user => user.id === userId) || null;
  const groups = data?.groups.filter(group => group.members.includes(userId)) || [];
  const group = groups.find(item => item.id === selectedGroupId) || groups[0] || null;
  const members = group ? group.members.map(id => data.users.find(user => user.id === id)).filter(Boolean) : [];
  const expenses = group ? data.expenses.filter(item => item.groupId === group.id) : [];
  const activity = group ? data.activity.filter(item => item.groupId === group.id) : [];
  const transfers = useMemo(() => {
    if (!group) return [];
    const net = Object.fromEntries(group.members.map(id => [id, 0]));
    expenses.forEach(item => {
      if (net[item.paidBy] !== undefined) net[item.paidBy] += Number(item.amount);
      Object.entries(item.splits || {}).forEach(([memberId, share]) => { if (net[memberId] !== undefined) net[memberId] -= Number(share); });
    });
    data.settledPairs.filter(item => item.groupId === group.id).forEach(item => {
      if (net[item.from] !== undefined) net[item.from] += Number(item.amount);
      if (net[item.to] !== undefined) net[item.to] -= Number(item.amount);
    });
    const debtors = Object.entries(net).filter(([, amount]) => amount < -0.01).map(([id, amount]) => ({ id, amount: -amount }));
    const creditors = Object.entries(net).filter(([, amount]) => amount > 0.01).map(([id, amount]) => ({ id, amount }));
    const result = [];
    while (debtors.length && creditors.length) {
      const from = debtors[0], to = creditors[0], amount = Math.round(Math.min(from.amount, to.amount) * 100) / 100;
      if (amount > 0) result.push({ from: from.id, to: to.id, amount });
      from.amount -= amount; to.amount -= amount;
      if (from.amount < 0.01) debtors.shift();
      if (to.amount < 0.01) creditors.shift();
    }
    return result;
  }, [data, expenses, group]);
  const myBalance = useMemo(() => {
    if (!group || !userId) return 0;
    let net = 0;
    expenses.forEach(item => {
      if (item.paidBy === userId) net += Number(item.amount);
      net -= Number(item.splits?.[userId] || 0);
    });
    data.settledPairs.filter(item => item.groupId === group.id).forEach(item => {
      if (item.from === userId) net += Number(item.amount);
      if (item.to === userId) net -= Number(item.amount);
    });
    return net;
  }, [data, expenses, group, userId]);

  const act = async action => {
    setBusy(true); setNotice('');
    try { await action(); await refresh(); setModal(''); }
    catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  };
  const signIn = user => { writeLocal('spliteasy.mock-user', user.id); setUserId(user.id); setView('overview'); setNotice(''); };
  const editExpense = expense => { setEditingExpense(expense); setModal('edit-expense'); };

  if (!data) return <main className="login-shell"><div className="login-heading"><h1>Loading SplitEasy…</h1><p>{notice || 'Connecting to the local mock API'}</p></div></main>;
  if (!currentUser) return <Login data={data} notice={notice} setNotice={setNotice} signIn={signIn} act={act} />;

  const saveGroup = form => {
    const startDate = form.get('startDate') || '', endDate = form.get('endDate') || '';
    const payload = { name: form.get('name'), startDate, endDate, dates: datesText(startDate, endDate), budget: Number(form.get('budget')) || 0 };
    return act(async () => {
      if (modal === 'group') { const result = await api.createGroup({ ...payload, ownerId: userId }); setSelectedGroupId(result.group.id); await refresh(); setView('groups'); return result; }
      const result = await api.updateGroup(group.id, payload); return result;
    });
  };

  return <div className={`mern-app ${dark ? 'is-dark' : 'is-light'}`}>
    <header className="mern-header"><a className="mern-brand" href="#home" onClick={event => { event.preventDefault(); setView('overview'); }}><span className="brand-mark"><img src="assets/logo.svg" alt="" /></span><strong>SplitEasy.</strong></a><div className="mern-header-actions"><span className="demo"><i className="demo-dot" />Local mockup</span><label className="user-preview"><span>Preview as</span><select aria-label="Preview as user" value={userId} onChange={event => signIn(data.users.find(user => user.id === event.target.value))}>{data.users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}</select></label><button className="icon-btn" onClick={() => setDark(value => !value)} aria-label="Switch theme">{dark ? '☼' : '☾'}</button><button className="avatar-button" onClick={() => setModal('profile')} aria-label="Open profile">{currentUser.avatarUrl ? <img className="avatar" src={currentUser.avatarUrl} alt="" /> : <span className="avatar mern-avatar">{initials(currentUser.name)}</span>}</button></div></header>
    <div className="mern-layout"><aside className="mern-sidebar"><div className="sidebar-profile"><span className="avatar mern-avatar">{initials(currentUser.name)}</span><div><strong>{currentUser.name}</strong><small>{currentUser.role} · local preview</small></div></div><nav>{[['overview','▦','Overview'],['groups','♧','My Groups'],['expenses','▤','Expenses'],['settlements','⇄','Settle Up'],['activity','◷','Activity']].map(([key, icon, title]) => <button key={key} className={`nav-item ${view === key ? 'active' : ''}`} onClick={() => setView(key)}><span className="nav-glyph">{icon}</span>{title}</button>)}</nav><div className="sidebar-bottom"><p>Mock API data is saved locally on this server. No database or invitations are connected yet.</p><button className="auth-text-button" onClick={() => { removeLocal('spliteasy.mock-user'); setUserId(''); setView('overview'); }}>Sign out</button></div></aside>
      <main className="mern-main">{notice && <div className="mern-alert" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
        {!group ? <section className="mern-empty card"><h1>Welcome, {currentUser.name.split(' ')[0]}</h1><p>You are not in a group yet. Add yourself to a trip to start splitting expenses.</p><button className="btn" onClick={() => setModal('group')}>＋ Create a group</button></section> : <>
          {view === 'overview' && <Overview user={currentUser} group={group} groupCount={groups.length} members={members} expenses={expenses} transfers={transfers} myBalance={myBalance} activity={activity} setView={setView} openModal={setModal} />}
          {view === 'groups' && <Groups groups={groups} query={groupQuery} setQuery={setGroupQuery} data={data} expenses={data.expenses} openModal={setModal} selectGroup={id => { setSelectedGroupId(id); setView('overview'); }} onEditGroup={id => { setSelectedGroupId(id); setModal('edit-group'); }} onManageMembers={id => { setSelectedGroupId(id); setModal('members'); }} onDeleteGroup={group => { if (window.confirm(`Delete “${group.name}” and all its expenses and settlements?`)) act(async () => { await api.deleteGroup(group.id); if (selectedGroupId === group.id) setSelectedGroupId(''); setView('groups'); }); }} />}
          {view === 'expenses' && <Expenses expenses={expenses} members={members} group={group} currentUser={currentUser} openModal={setModal} query={expenseQuery} setQuery={setExpenseQuery} onEdit={editExpense} onDelete={expense => { if (window.confirm(`Delete “${expense.title}”?`)) act(() => api.deleteExpense(expense.id)); }} />}
          {view === 'settlements' && <Settlements transfers={transfers} settled={data.settledPairs.filter(item => item.groupId === group.id)} members={members} currentUser={currentUser} group={group} onSettle={transfer => act(() => api.settle(group.id, transfer))} />}
          {view === 'activity' && <ActivityPage group={group} activity={activity} query={activityQuery} setQuery={setActivityQuery} />}
        </>}
      </main>
    </div><nav className="bottom-nav" aria-label="Main navigation"><div className="nav-pill">{[['overview','assets/nav-overview.svg','Overview'],['groups','assets/nav-groups.svg','My Groups'],['expenses','assets/nav-expenses.svg','Expenses']].map(([key,icon,label]) => <button key={key} className={`bottom-item ${view === key ? 'active' : ''}`} aria-label={label} aria-current={view === key ? 'page' : undefined} onClick={() => setView(key)}><span><img src={icon} alt="" /></span>{view === key && <small>{label}</small>}</button>)}</div><button className={`bottom-settle ${view === 'settlements' ? 'active' : ''}`} aria-label="Settle Up" aria-current={view === 'settlements' ? 'page' : undefined} onClick={() => setView('settlements')}><img src="assets/nav-settle.svg" alt="" />{view === 'settlements' && <small>Settle Up</small>}</button></nav>
    {modal && <Modal title={modal === 'expense' ? 'Add an expense' : modal === 'edit-expense' ? 'Edit expense' : modal === 'members' ? 'Manage group members' : modal === 'profile' ? 'Your profile' : modal === 'group' ? 'Create a group' : 'Edit group'} onClose={() => { setModal(''); setEditingExpense(null); setNotice(''); }}>
      {(modal === 'expense' || modal === 'edit-expense') && group && <ExpenseForm key={editingExpense?.id || 'new-expense'} expense={modal === 'edit-expense' ? editingExpense : null} members={members} user={currentUser} group={group} busy={busy} onClose={() => { setModal(''); setEditingExpense(null); }} onSubmit={form => { const payload = { groupId: group.id, title: form.get('title'), amount: Number(form.get('amount')), category: form.get('category'), paidBy: form.get('paidBy'), participants: form.getAll('participants'), splitMethod: form.get('splitMethod'), rules: JSON.parse(form.get('rules') || '{}') }; return act(() => modal === 'edit-expense' ? api.updateExpense(editingExpense.id, payload) : api.addExpense(payload)); }} />}
      {modal === 'members' && group && <MembersForm members={members} busy={busy} onRemove={id => act(() => api.removeMember(group.id, id))} onAdd={form => act(() => api.addMember(group.id, { name: form.get('name'), email: form.get('email') }))} />}
      {(modal === 'group' || modal === 'edit-group') && <GroupForm group={modal === 'edit-group' ? group : null} busy={busy} onClose={() => setModal('')} onSubmit={saveGroup} />}
      {modal === 'profile' && <Profile user={currentUser} busy={busy} onClose={() => setModal('')} onSignOut={() => { removeLocal('spliteasy.mock-user'); setUserId(''); setView('overview'); setModal(''); }} onSave={form => act(() => api.updateUser(userId, { name: form.get('name'), avatarUrl: form.get('avatarUrl') }))} />}
    </Modal>}
  </div>;
}

function Login({ data, notice, setNotice, signIn, act }) {
  const [register, setRegister] = useState(false);
  return <main className="login-shell"><a className="login-brand" href="#"><img src="assets/logo.svg" alt="" /><span>SplitEasy.</span></a><section className="login-content"><div className="login-heading"><h1>{register ? 'Create your account' : 'Welcome back'}</h1><p>{register ? 'Create a local preview account to continue.' : 'Sign in to view shared trips and balances.'}</p></div><div className="login-panel">
    {!register && <><div className="demo-logins">{data.users.slice(0, 2).map((user, index) => <button className="demo-login" key={user.id} onClick={() => signIn(user)}><span className={`demo-avatar ${index ? 'member' : ''}`}>{initials(user.name)}</span><span><small>Login as {user.role}</small><strong>{user.name}</strong></span><b>→</b></button>)}</div><div className="login-divider"><span>or sign in with email</span></div></>}
    {notice && <div className="auth-notice" role="status">{notice}</div>}
    <form className="auth-form" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); setNotice(''); if (register) act(async () => { const result = await api.register({ name: form.get('name'), email: form.get('email') }); signIn(result.user); }); else { const user = data.users.find(item => item.email.toLowerCase() === String(form.get('email')).trim().toLowerCase()); if (user) signIn(user); else setNotice('No local preview account uses that email yet. Create an account to add one.'); } }}>
      {register && <label className="auth-field"><span>Full name</span><input name="name" placeholder="Your name" required /></label>}
      <label className="auth-field"><span>Email address</span><input type="email" name="email" placeholder="you@example.com" required /></label>
      <label className="auth-field"><span>Password</span><input type="password" name="password" placeholder="Any password for this preview" minLength="6" required /></label>
      <button className="auth-submit" type="submit">{register ? 'Create local account' : 'Sign in'}<span>→</span></button>
    </form><p className="auth-switch">{register ? 'Already have an account?' : 'New to SplitEasy?'} <button type="button" onClick={() => { setNotice(''); setRegister(value => !value); }}>{register ? 'Sign in' : 'Create an account'}</button></p>
    <p className="login-terms">Demo users and changes stay in this local project folder. No real email is sent.</p>
  </div></section></main>;
}

function PageHead({ eyebrow, title, children }) { return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1 className="page-title">{title}</h1></div><div className="mern-page-actions">{children}</div></div>; }
function Overview({ user, group, groupCount, members, expenses, transfers, myBalance, activity, setView, openModal }) {
  const paid = expenses.filter(item => item.paidBy === user.id).reduce((sum, item) => sum + Number(item.amount), 0);
  const share = expenses.reduce((sum, item) => sum + Number(item.splits?.[user.id] || 0), 0);
  const received = transfers.filter(item => item.to === user.id).reduce((sum, item) => sum + item.amount, 0);
  const owed = transfers.filter(item => item.from === user.id).reduce((sum, item) => sum + item.amount, 0);
  const spent = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
  return <><PageHead eyebrow="Your personal view" title={`Hello, ${user.name.split(' ')[0]}`}><button className="btn" onClick={() => openModal('expense')}>＋ Add expense</button></PageHead><p className="subtitle">Your share and balances in {group.name}.</p>
    <div className="personal-banner"><div><span className="tag">YOUR GROUP</span><h2>{group.name}</h2><p>{group.dates} · {members.length} members</p></div><div className="personal-net"><small>Your balance</small><strong className={myBalance > 0 ? 'positive' : myBalance < 0 ? 'negative' : 'neutral'}>{money(Math.abs(myBalance))}</strong><small>{myBalance > 0 ? 'Others owe you' : myBalance < 0 ? `You owe ${money(Math.abs(myBalance))}` : 'All settled'}</small></div></div>
    <section className="metrics personal-metrics"><Metric title="You paid" value={money(paid)} foot="Your payments" /><Metric title="Your share" value={money(share)} foot="Across group expenses" /><Metric title="You owe" value={money(owed)} foot="To group members" /><Metric title="You are owed" value={money(received)} foot="From group members" /></section>
    <div className="dashboard-grid"><section className="card"><div className="section-head"><div><h2 className="section-title">Group members</h2><p className="subtitle">Every member can be included in a split.</p></div><button className="link-button" onClick={() => openModal('members')}>Manage</button></div><div className="member-grid">{members.map(member => <Member key={member.id} user={member} current={member.id === user.id} />)}</div><button className="link-button" onClick={() => openModal('members')}>＋ Add a member to this group</button></section>
    <section className="card"><div className="section-head"><div><h2 className="section-title">Pending between members</h2><p className="subtitle">Balances calculated from saved expense splits</p></div><button className="link-button" onClick={() => setView('settlements')}>View all →</button></div>{transfers.filter(item => item.from === user.id || item.to === user.id).length ? transfers.filter(item => item.from === user.id || item.to === user.id).map(item => <Transfer key={`${item.from}-${item.to}`} transfer={item} members={members} />) : <p className="muted">No outstanding balance for you.</p>}</section>
    <section className="card"><div className="section-head"><div><h2 className="section-title">Recent expenses</h2><p className="subtitle">Group total: {money(spent)} · {expenses.length} expenses</p></div><button className="link-button" onClick={() => setView('expenses')}>See all →</button></div><ExpenseList expenses={expenses.slice(0, 4)} members={members} user={user} /></section>
    <section className="card"><div className="section-head"><div><h2 className="section-title">Spending breakdown</h2><p className="subtitle">{groupCount} groups · expenses by category in {group.name}</p></div></div><SpendingBreakdown expenses={expenses} /></section>
    <section className="card"><div className="section-head"><h2 className="section-title">Recent activity</h2><button className="link-button" onClick={() => setView('activity')}>View all →</button></div>{activity.slice(0, 5).map(item => <div className="activity-row" key={item.id}><img src="assets/activity.svg" alt="" /><span>{item.text}</span><time>{item.date}</time></div>)}</section></div>
  </>;
}
function Metric({ title, value, foot }) { return <article className="metric"><div className="metric-label">{title}</div><div className="metric-value">{value}</div><div className="metric-note">{foot}</div></article>; }
function SpendingBreakdown({ expenses }) { const totals = categories.map(category => ({ category, total: expenses.filter(item => item.category === category).reduce((sum, item) => sum + Number(item.amount), 0) })).filter(item => item.total > 0).sort((a, b) => b.total - a.total); const max = Math.max(1, ...totals.map(item => item.total)); return totals.length ? <div className="spending-breakdown">{totals.map(item => <div className="spending-row" key={item.category}><span>{item.category}</span><div className="spending-track"><span style={{ width: `${item.total / max * 100}%` }} /></div><strong>{money(item.total)}</strong></div>)}</div> : <p className="empty">Category spending will appear after the first expense.</p>; }
function ActivityPage({ group, activity, query, setQuery }) { const visible = activity.filter(item => item.text.toLowerCase().includes(query.trim().toLowerCase())); return <><PageHead eyebrow={group.name} title="Activity" /><section className="card"><div className="section-head"><div><h2 className="section-title">Group activity</h2><p className="subtitle">Updates and changes for this group.</p></div><span className="status">{visible.length} items</span></div><label className="field expense-search"><span className="field-label">Search activity</span><input className="form-control" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search group activity" /></label>{visible.length ? visible.map(item => <div className="activity-row" key={item.id}><img src="assets/activity.svg" alt="" /><span>{item.text}</span><time>{item.date}</time></div>) : <p className="empty">No activity matches your search.</p>}</section></>; }
function Member({ user, current }) { return <div className="member-chip"><Avatar user={user} /><div><strong>{user.name}{current ? ' (you)' : ''}</strong><small>{user.role}</small></div></div>; }
function Avatar({ user }) { return user.avatarUrl ? <img className="member-avatar" src={user.avatarUrl} alt="" /> : <span className="member-avatar mern-avatar">{initials(user.name)}</span>; }
function Groups({ groups, query, setQuery, data, expenses, openModal, selectGroup, onEditGroup, onManageMembers, onDeleteGroup }) { const visible = groups.filter(group => group.name.toLowerCase().includes(query.trim().toLowerCase())); return <><PageHead eyebrow="Shared trips" title="My Groups"><button className="btn" onClick={() => openModal('group')}>＋ Create group</button></PageHead><label className="field expense-search"><span className="field-label">Search groups</span><input className="form-control" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by group name" /></label><div className="group-grid mern-group-grid">{visible.length ? visible.map(group => { const members = group.members.map(id => data.users.find(member => member.id === id)).filter(Boolean), groupExpenses = expenses.filter(item => item.groupId === group.id), spent = groupExpenses.reduce((sum, item) => sum + item.amount, 0); return <article className="group-card mern-group-card" key={group.id} tabIndex="0" aria-label={`${group.name}, open group`} onClick={() => selectGroup(group.id)} onKeyDown={event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); selectGroup(group.id); } }}><div className="group-actions"><button className="btn small ghost" onClick={event => { event.stopPropagation(); onEditGroup(group.id); }}>Edit</button><button className="btn small ghost" onClick={event => { event.stopPropagation(); onManageMembers(group.id); }}>＋ Add members</button><button className="btn small ghost" aria-label={`Delete ${group.name}`} onClick={event => { event.stopPropagation(); onDeleteGroup(group); }}>Delete</button></div><img className="trip-art" src="assets/goa-illustration.png" alt="" /><span className="tag">YOUR GROUP</span><h2>{group.name}</h2><p className="subtitle">{group.dates} · {group.members.length} members</p><div className="member-grid">{members.map(member => <Member key={member.id} user={member} />)}</div><div className="budget"><div className="budget-row"><span>{groupExpenses.length} expenses</span><strong>{money(spent)} / {money(group.budget)}</strong></div><div className="progress"><span style={{ width: `${Math.min(100, spent / (group.budget || 1) * 100)}%` }} /></div></div></article>; }) : <div className="empty">No groups match your search.</div>}</div></>; }
function Expenses({ expenses, members, group, currentUser, openModal, query, setQuery, onEdit, onDelete }) { const visible = expenses.filter(item => `${item.title} ${item.category} ${members.find(person => person.id === item.paidBy)?.name || ''}`.toLowerCase().includes(query.trim().toLowerCase())); return <><PageHead eyebrow={group.name} title="Expenses"><button className="btn" onClick={() => openModal('expense')}>＋ Add expense</button></PageHead><section className="card"><div className="section-head"><div><h2 className="section-title">Group expenses</h2><p className="subtitle">Your personal share is shown beside each expense.</p></div><span className="status">{visible.length} of {expenses.length} items</span></div><label className="field expense-search"><span className="field-label">Search expenses</span><input className="form-control" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search title, category or payer" /></label><ExpenseList expenses={visible} members={members} user={currentUser} emptyMessage={query.trim() ? 'No expenses match your search.' : 'No expenses yet. Add one to create the first split.'} actions={item => <><button className="btn small ghost" onClick={() => onEdit(item)}>Edit</button><button className="btn small ghost" onClick={() => onDelete(item)}>Delete</button></>} /></section></>; }
function ExpenseList({ expenses, members, user, actions, emptyMessage = 'No expenses yet. Add one to create the first split.' }) { return <div className="expense-list">{expenses.length ? expenses.map(item => { const payer = members.find(member => member.id === item.paidBy); return <div className="expense-row mern-expense" key={item.id}><span className="expense-icon"><img src={`assets/${icons[item.category] || icons.Miscellaneous}`} alt="" /></span><div className="expense-copy"><strong>{item.title}</strong><span>{item.category} · paid by {payer?.name || 'Member'} · split with {Object.keys(item.splits || {}).length}</span></div><div className="expense-amount"><strong>{money(item.amount)}</strong><span>Your share: {money(item.splits?.[user.id] || 0)}</span></div>{actions?.(item)}</div>; }) : <div className="empty">{emptyMessage}</div>}</div>; }
function Transfer({ transfer, members, onSettle, own = '' }) { const from = members.find(member => member.id === transfer.from), to = members.find(member => member.id === transfer.to); return <div className="settlement-person mern-transfer"><span><strong>{from?.name || 'Member'} → {to?.name || 'Member'}</strong><br /><small className="muted">{own || `${from?.name || 'Member'} owes ${to?.name || 'Member'}`}</small></span><span className="settlement-amount"><strong>{money(transfer.amount)}</strong></span>{onSettle && <button className="btn small green" onClick={() => onSettle({ from: transfer.from, to: transfer.to, amount: transfer.amount })}>Mark settled</button>}</div>; }
function Settlements({ transfers, settled = [], members, currentUser, group, onSettle }) { const mine = transfers.filter(item => item.from === currentUser.id || item.to === currentUser.id), person = id => members.find(member => member.id === id)?.name || 'Member'; return <><PageHead eyebrow={group.name} title="Settle Up"><span className="status">{transfers.length ? `${transfers.length} pending` : 'All settled'}</span></PageHead><p className="subtitle">Balances are personalized for {currentUser.name} and based on each expense’s participant list.</p><section className="settlement-card"><div className="section-head"><div><h2 className="section-title">Your settlements</h2><p className="subtitle">Other members see their own incoming and outgoing balances.</p></div></div>{mine.length ? mine.map(item => <Transfer key={`${item.from}-${item.to}`} transfer={item} members={members} own={item.from === currentUser.id ? 'You need to pay' : 'You should receive'} onSettle={item.from === currentUser.id ? onSettle : undefined} />) : <div className="empty">You have no pending settlements.</div>}</section><section className="card settlement-plan-card"><div className="section-head"><h2 className="section-title">Group-wide balance plan</h2></div>{transfers.length ? transfers.map(item => <Transfer key={`all-${item.from}-${item.to}`} transfer={item} members={members} />) : <p className="muted">All members are settled up.</p>}</section><section className="card"><div className="section-head"><h2 className="section-title">Settlement history</h2><span className="status">{settled.length} recorded</span></div>{settled.length ? [...settled].reverse().map(item => <div className="expense-row mern-expense" key={item.id}><div className="expense-copy"><strong>{person(item.from)} → {person(item.to)}</strong><span>Recorded settlement · {item.date}</span></div><div className="expense-amount"><strong>{money(item.amount)}</strong><span>Settled</span></div></div>) : <p className="muted">Completed settlements will appear here.</p>}</section></>; }

function Modal({ title, onClose, children }) {
  const modalRef = useRef(null);
  const titleId = `dialog-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  useEffect(() => {
    const previous = document.activeElement;
    const focusables = () => [...(modalRef.current?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') || [])];
    focusables()[0]?.focus();
    const onKeyDown = event => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return; }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previous?.focus?.(); };
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section ref={modalRef} className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId}><div className="modal-head"><h2 id={titleId}>{title}</h2><button className="close-btn" onClick={onClose} aria-label="Close">×</button></div>{children}</section></div>;
}
function FormActions({ busy, onClose, label }) { return <div className="modal-footer"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn" disabled={busy}>{busy ? 'Saving…' : label}</button></div>; }
function ExpenseForm({ expense, members, user, group, busy, onClose, onSubmit }) {
  const [selected, setSelected] = useState(expense ? Object.keys(expense.splits || {}) : members.map(member => member.id));
  const [method, setMethod] = useState(expense?.splitMethod || 'Evenly');
  const [rules, setRules] = useState(expense ? Object.fromEntries(Object.entries(expense.splits || {}).map(([id, value]) => [id, expense.splitMethod === 'Percent' ? value / expense.amount * 100 : value])) : {});
  const [amount, setAmount] = useState(expense?.amount || 0);
  const [error, setError] = useState('');
  const defaults = method === 'Exact' ? amount / Math.max(1, selected.length) : method === 'Percent' ? 100 / Math.max(1, selected.length) : 1;
  const ruleValue = id => Number(rules[id] ?? defaults);
  const ruleSum = selected.reduce((sum, id) => sum + ruleValue(id), 0);
  const shareOf = id => {
    if (!selected.includes(id)) return 0;
    if (method === 'Exact') return ruleValue(id);
    if (method === 'Evenly') return amount / Math.max(1, selected.length);
    if (method === 'Percent') return amount * ruleValue(id) / 100;
    return amount * ruleValue(id) / Math.max(.0001, ruleSum);
  };
  const submit = event => {
    event.preventDefault();
    if (!selected.length) { setError('Select at least one member to share this expense.'); return; }
    if (method === 'Exact' && Math.round(ruleSum * 100) !== Math.round(amount * 100)) { setError('Exact amounts must add up to the expense total.'); return; }
    if (method === 'Percent' && Math.abs(ruleSum - 100) > .001) { setError('Percentages must add up to 100%.'); return; }
    setError('');
    const form = new FormData(event.currentTarget);
    form.set('splitMethod', method); form.set('rules', JSON.stringify(Object.fromEntries(selected.map(id => [id, ruleValue(id)]))));
    onSubmit(form);
  };
  return <form onSubmit={submit}><div className="modal-body"><label className="field"><span className="field-label">Expense name</span><input className="form-control" name="title" defaultValue={expense?.title || ''} placeholder="e.g. Dinner by the beach" required /></label><div className="two-col"><label className="field"><span className="field-label">Amount (INR)</span><input className="form-control" name="amount" type="number" min=".01" step=".01" defaultValue={expense?.amount || ''} required onChange={event => setAmount(Number(event.target.value) || 0)} /></label><label className="field"><span className="field-label">Category</span><select className="form-control" name="category" defaultValue={expense?.category || categories[0]}>{categories.map(category => <option key={category}>{category}</option>)}</select></label></div><label className="field"><span className="field-label">Paid by</span><select className="form-control" name="paidBy" defaultValue={expense?.paidBy || user.id}>{members.map(member => <option key={member.id} value={member.id}>{member.name}{member.id === user.id ? ' (you)' : ''}</option>)}</select></label><div className="field"><span className="field-label">Split method</span><div className="split-methods">{['Evenly','Exact','Shares','Percent'].map(item => <button className={`method ${method === item ? 'active' : ''}`} type="button" key={item} onClick={() => { setMethod(item); setRules({}); setError(''); }}>{item === 'Evenly' ? '◎' : item === 'Exact' ? '123' : item === 'Shares' ? '◉' : '％'}<br />{item}</button>)}</div>{members.map(member => { const included = selected.includes(member.id); return <div className="participant-row" key={member.id}><input aria-label={`Include ${member.name}`} name="participants" type="checkbox" value={member.id} checked={included} onChange={event => setSelected(value => event.target.checked ? [...value, member.id] : value.filter(id => id !== member.id))} /><Avatar user={member} /><strong>{member.name}{member.id === user.id ? ' (you)' : ''}</strong>{included && method !== 'Evenly' && <input className="form-control split-rule" aria-label={`${method} for ${member.name}`} type="number" min="0" step={method === 'Exact' ? '.01' : '.1'} value={rules[member.id] ?? defaults} onChange={event => setRules(value => ({ ...value, [member.id]: event.target.value }))} />}{included && <span className="share-value">{money(shareOf(member.id))}</span>}</div>; })}{method !== 'Evenly' && <div className="metric-note split-total">{method === 'Exact' ? `Split: ${money(ruleSum)} / ${money(amount)}` : method === 'Percent' ? `Total: ${ruleSum.toFixed(1)}%` : `Total shares: ${ruleSum.toFixed(1)}`}</div>}{error && <div className="auth-notice" role="alert">{error}</div>}</div><p className="page-footer">{group.name} members appear here. Uncheck anyone who should not share this expense.</p></div><FormActions busy={busy} onClose={onClose} label={expense ? 'Save changes' : 'Save expense'} /></form>;
}
function MembersForm({ members, busy, onAdd, onRemove }) { return <><div className="modal-body"><p className="subtitle">Add a person to this group. Members with expense or settlement history stay attached to that history.</p><div className="member-grid">{members.map(user => <div className="member-chip" key={user.id}><Avatar user={user} /><div><strong>{user.name}</strong><small>{user.role}</small></div><button className="btn small ghost" disabled={busy || members.length === 1} onClick={() => { if (window.confirm(`Remove ${user.name} from this group?`)) onRemove(user.id); }}>Remove</button></div>)}</div><form id="member-add-form" onSubmit={event => { event.preventDefault(); onAdd(new FormData(event.currentTarget)); event.currentTarget.reset(); }}><label className="field"><span className="field-label">Member name</span><input className="form-control" name="name" placeholder="e.g. Yash Sharma" required /></label><label className="field"><span className="field-label">Email for this preview account</span><input className="form-control" name="email" type="email" placeholder="yash@example.com" required /></label><button className="btn" type="submit" disabled={busy}>{busy ? 'Adding…' : '＋ Add member'}</button></form><p className="page-footer">No invitation email is sent in this mockup.</p></div></>; }
function GroupForm({ group, busy, onClose, onSubmit }) { return <form onSubmit={event => { event.preventDefault(); onSubmit(new FormData(event.currentTarget)); }}><div className="modal-body"><label className="field"><span className="field-label">Group name</span><input className="form-control" name="name" defaultValue={group?.name || ''} placeholder="e.g. Goa Trip 2026" required /></label><div className="two-col"><label className="field"><span className="field-label">Start date</span><input className="form-control" name="startDate" type="date" defaultValue={group?.startDate || ''} /></label><label className="field"><span className="field-label">End date</span><input className="form-control" name="endDate" type="date" defaultValue={group?.endDate || ''} /></label></div><label className="field"><span className="field-label">Budget (INR)</span><input className="form-control" name="budget" type="number" min="0" defaultValue={group?.budget || 35000} /></label>{!group && <p className="page-footer">You’ll be the first member of this group.</p>}</div><FormActions busy={busy} onClose={onClose} label={group ? 'Save changes' : 'Create group'} /></form>; }
function Profile({ user, busy, onClose, onSave, onSignOut }) { return <form onSubmit={event => { event.preventDefault(); onSave(new FormData(event.currentTarget)); }}><div className="modal-body"><div className="profile-summary"><Avatar user={user} /><div className="profile-identity"><strong>{user.name}</strong><span>{user.email}</span><span className="profile-demo">Local preview · {user.role}</span></div></div><label className="field"><span className="field-label">Display name</span><input className="form-control" name="name" defaultValue={user.name} required /></label><label className="field"><span className="field-label">Avatar image URL</span><input className="form-control" name="avatarUrl" type="url" defaultValue={user.avatarUrl} placeholder="https://example.com/avatar.jpg" /></label><p className="page-footer">Profile updates are saved through the local API. Real sign-in will be added with the database.</p><button type="button" className="btn ghost" onClick={onSignOut}>Sign out</button></div><FormActions busy={busy} onClose={onClose} label="Save profile" /></form>; }

