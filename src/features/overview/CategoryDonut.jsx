import { money } from '../../utils/format.js';
import { getCategoryTotals } from './overviewStats.js';

// Spending by Category: a donut drawn with a conic-gradient plus a legend, both from real expenses.
export default function CategoryDonut({ expenses, onViewBreakdown }) {
  const { rows, grandTotal } = getCategoryTotals(expenses);

  // Build "colour from% to%" stops, one per category that has spending.
  let start = 0;
  const stops = rows
    .filter(row => row.total > 0)
    .map(row => {
      const end = start + row.share * 100;
      const stop = `var(--overview-cat-${row.category.toLowerCase()}) ${start}% ${end}%`;
      start = end;
      return stop;
    });
  const ring = stops.length ? `conic-gradient(${stops.join(', ')})` : 'var(--surface-raised)';

  return (
    <section className="overview-card overview-donut">
      <div className="overview-card__heading">
        <h2>Spending by Category</h2>
        <p>Recent expense distribution</p>
      </div>
      <div className="overview-donut__body">
        <div className="overview-donut__chart" style={{ background: ring }} role="img" aria-label="Spending by category">
          <div className="overview-donut__total">
            <strong>{money(grandTotal)}</strong>
            <span>Total spent</span>
          </div>
        </div>
        <ul className="overview-donut__legend">
          {rows.map(row => (
            <li key={row.category}>
              <i style={{ background: `var(--overview-cat-${row.category.toLowerCase()})` }} />
              <span>{row.category}</span>
              <strong>{Math.round(row.share * 100)}%</strong>
            </li>
          ))}
        </ul>
      </div>
      <div className="overview-donut__footer">
        <span>All amounts in INR</span>
        <button className="overview-link" onClick={onViewBreakdown}>
          View Breakdown
        </button>
      </div>
    </section>
  );
}
