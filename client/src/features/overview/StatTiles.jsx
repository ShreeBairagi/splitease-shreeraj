import { money } from '../../utils/format.js';

function Tile({ tone, icon, label, value, note, valueTone, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`overview-tile overview-tile--${tone}`} onClick={onClick}>
      <span className="overview-tile__label">
        <span className="overview-tile__badge">
          <img src={`assets/${icon}.svg`} alt="" width="14" height="14" />
        </span>
        {label}
      </span>
      <strong className={`overview-tile__value overview-tile__value--${valueTone}`}>{value}</strong>
      <span className={`overview-tile__note ${onClick ? 'overview-tile__note--link' : ''}`}>{note}</span>
    </Tag>
  );
}

// What the first tile says about the sign of the net balance (the amount itself is never signed).
function describeNet(net) {
  if (net > 0) return 'You are owed overall';
  if (net < 0) return 'You owe overall';
  return 'All settled';
}

// The four tiles at the top of Overview. Amounts are never negative: the wording says who owes whom.
export default function StatTiles({ balances, groupCount, onViewGroups }) {
  const { net, owe, owed } = balances;

  return (
    <div className="overview-tiles">
      <Tile
        tone="green"
        icon="net"
        label="Net balance"
        value={money(Math.abs(net))}
        valueTone={net > 0 ? 'green' : 'plain'}
        note={describeNet(net)}
      />
      <Tile tone="plain" icon="owe" label="You Owe" value={money(owe)} valueTone="plain" note="Pending debt to friends" />
      <Tile
        tone="green"
        icon="owed"
        label="You Are Owed"
        value={money(owed)}
        valueTone="green"
        note="Money to be received"
      />
      <Tile
        tone="plain"
        icon="groups-metric"
        label="Active Groups"
        value={groupCount}
        valueTone="plain"
        note="View all groups"
        onClick={onViewGroups}
      />
    </div>
  );
}
