import { useApp } from '../../app/AppContext.jsx';
import SettleUpHome from './SettleUpHome.jsx';
import OutsideSettlementPage from './OutsideSettlementPage.jsx';
import PersonPage from './PersonPage.jsx';
import PayRequestPage from './PayRequestPage.jsx';
import TrackRequestPage from './TrackRequestPage.jsx';

// Settle Up and everything below it. The part of the URL after "#/settle/" picks the screen:
//   (nothing)                          the Settle Up overview
//   person/:id                         everything unpaid and paid between you and one person
//   request/:id                        pay your share of a payment request (Riya's view)
//   track/:id                          follow what others have paid on a request you paid for
//   track/:id/outside/:memberId        confirm that someone settled outside SplitEasy
export default function SettlementsPage() {
  const { route } = useApp();
  const [section, id, action, memberId] = (route.params.rest || '').split('/');

  if (section === 'person' && id) return <PersonPage personId={id} />;
  if (section === 'request' && id) return <PayRequestPage requestId={id} />;
  if (section === 'track' && id && action === 'outside' && memberId) {
    return <OutsideSettlementPage requestId={id} memberId={memberId} />;
  }
  if (section === 'track' && id) return <TrackRequestPage requestId={id} />;
  return <SettleUpHome />;
}
