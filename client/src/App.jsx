import { AppProvider, useApp } from './app/AppContext.jsx';
import ActivityPage from './features/activity/ActivityPage.jsx';
import LoginPage from './features/auth/LoginPage.jsx';
import ProfilePage from './features/auth/ProfilePage.jsx';
import RegisterPage from './features/auth/RegisterPage.jsx';
import ProfileDrawer from './features/auth/ProfileDrawer.jsx';
import ExpenseFormPage from './features/expenses/ExpenseFormPage.jsx';
import ExpensesPage from './features/expenses/ExpensesPage.jsx';
import GroupDetailsPage from './features/groups/GroupDetailsPage.jsx';
import GroupsPage from './features/groups/GroupsPage.jsx';
import OverviewPage from './features/overview/OverviewPage.jsx';
import SavedPage from './features/saved/SavedPage.jsx';
import SettlementsPage from './features/settlements/SettlementsPage.jsx';

// Picks the screen for the current route (see app/routes.js for the list of routes).
function Screens() {
  const { loaded, me, route, profileOpen, notice } = useApp();

  if (!loaded) {
    return <p style={{ padding: 24 }}>{notice || 'Loading SplitEasy…'}</p>;
  }
  if (!me) return route.name === 'register' ? <RegisterPage /> : <LoginPage />;

  const pages = {
    overview: <OverviewPage />,
    groups: <GroupsPage />,
    group: <GroupDetailsPage />,
    expenses: <ExpensesPage />,
    'expense-new': <ExpenseFormPage />,
    'expense-edit': <ExpenseFormPage />,
    settle: <SettlementsPage />,
    activity: <ActivityPage />,
    saved: <SavedPage />,
    profile: <ProfilePage />,
    // Signed-in people who open the sign-in or sign-up address land on the Overview.
    login: <OverviewPage />,
    register: <OverviewPage />,
  };

  return (
    <>
      {pages[route.name]}
      {profileOpen && <ProfileDrawer />}
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Screens />
    </AppProvider>
  );
}
