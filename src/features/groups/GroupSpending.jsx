import { money } from '../../utils/format.js';

// Colour of each category in the donut and legend (css variables in group-details.css).
const COLOR = category => `var(--gd-cat-${category.toLowerCase()})`;

// Small gap (in percent of the circle) between neighbouring segments, as in Figma.
const GAP = 0.5;

// Donut chart of spending per category, drawn from the real totals, with a legend.
export default function GroupSpending({ totals, spent, expenseCount }) {
  let offset = 0;

  return (
    <section className="gd-card gd-spending">
      <div className="gd-card__titles">
        <h2>Spending Breakdown</h2>
        <p className="gd-card__sub">
          {expenseCount} group {expenseCount === 1 ? 'expense' : 'expenses'}
        </p>
      </div>
      {totals.length ? (
        <div className="gd-spending__body">
          <div className="gd-donut">
            <svg viewBox="0 0 100 100" role="img" aria-label="Spending by category">
              <circle className="gd-donut__base" cx="50" cy="50" r="42.5" pathLength="100" />
              {totals.map(item => {
                const segment = (
                  <circle
                    key={item.category}
                    cx="50"
                    cy="50"
                    r="42.5"
                    pathLength="100"
                    style={{ stroke: COLOR(item.category) }}
                    strokeDasharray={`${Math.max(item.percent - GAP, 0.1)} ${100 - item.percent + GAP}`}
                    strokeDashoffset={-(offset + GAP / 2)}
                  />
                );
                offset += item.percent;
                return segment;
              })}
            </svg>
            <div className="gd-donut__center">
              <strong>{money(spent)}</strong>
              <span>Total spent</span>
            </div>
          </div>
          <ul className="gd-legend">
            {totals.map(item => (
              <li key={item.category}>
                <i style={{ background: COLOR(item.category) }} />
                <span>{item.category}</span>
                <b>{Math.round(item.percent)}%</b>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="gd-empty">Category spending will appear after the first expense.</p>
      )}
    </section>
  );
}
