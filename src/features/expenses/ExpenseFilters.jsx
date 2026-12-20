import { CATEGORIES } from './categories.js';

// Search box and category dropdown above the expense list.
export default function ExpenseFilters({ search, onSearch, category, onCategory }) {
  return (
    <div className="expenses-filters">
      <label className="expenses-filters__search">
        <span className="icon expenses-filters__search-icon" />
        <input
          type="search"
          placeholder="Search expenses…"
          aria-label="Search expenses"
          value={search}
          onChange={event => onSearch(event.target.value)}
        />
      </label>
      <label className="expenses-filters__category">
        <span className="expenses-filters__current">{category || 'All Categories'}</span>
        <select aria-label="Filter by category" value={category} onChange={event => onCategory(event.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map(name => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <span className="icon expenses-filters__chevron" />
      </label>
    </div>
  );
}
