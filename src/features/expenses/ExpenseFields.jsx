import { useState } from 'react';
import { formatLongDate } from './expenseDates.js';
import { CATEGORIES } from './categories.js';

const MONEY_TEXT = /^\d*\.?\d{0,2}$/;
const inRupees = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Small field components for the top of the form. `variant` picks the Figma layout:
// "desktop" (fields inside the details card) or "mobile" (centered amount and pill-shaped title).

export function TitleField({ value, onChange, error, variant }) {
  return (
    <label className={`expense-form__field expense-form__title expense-form__title--${variant}`}>
      <span className="expense-form__label">What’s this for?</span>
      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder="e.g. Dinner in Goa"
        maxLength={60}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        data-invalid={error ? '' : undefined}
      />
      {error && <span className="expense-form__error">{error}</span>}
    </label>
  );
}

export function AmountField({ value, onChange, error, variant }) {
  const [focused, setFocused] = useState(false);
  const amount = Number(value);
  // Shows 2,400.00 once the person leaves the box, and the plain typed text while typing.
  const shown = !focused && value !== '' && Number.isFinite(amount) ? inRupees.format(amount) : value;
  const size = shown.length > 10 ? 'long' : 'normal';

  return (
    <label className={`expense-form__field expense-form__amount expense-form__amount--${variant}`}>
      <span className="expense-form__label">Enter amount to split</span>
      <span className={`expense-form__amount-box is-${size}`}>
        <span className="expense-form__currency">₹</span>
        <input
          inputMode="decimal"
          placeholder="0.00"
          value={shown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={event => {
            const text = event.target.value.replace(/,/g, '');
            if (MONEY_TEXT.test(text)) onChange(text);
          }}
          aria-invalid={Boolean(error)}
          data-invalid={error ? '' : undefined}
        />
      </span>
      {error && <span className="expense-form__error">{error}</span>}
    </label>
  );
}

export function DateField({ value, onChange }) {
  return (
    <label className="expense-form__field expense-form__date">
      <span className="expense-form__label">Date</span>
      <span className="expense-form__date-box">
        <span className="icon expense-form__date-icon" />
        <span className="expense-form__date-text">{formatLongDate(value)}</span>
        <span className="icon expense-form__date-chevron" />
        <input
          type="date"
          aria-label="Date"
          value={value}
          onChange={event => event.target.value && onChange(event.target.value)}
          onClick={event => event.currentTarget.showPicker?.()}
        />
      </span>
    </label>
  );
}

export function CategoryField({ value, onChange }) {
  // Figma lays the six choices out as two rows of three.
  const rows = [CATEGORIES.slice(0, 3), CATEGORIES.slice(3)];
  return (
    <div className="expense-form__field">
      <span className="expense-form__label" id="expense-category-label">
        Category
      </span>
      <div className="expense-form__chips" role="group" aria-labelledby="expense-category-label">
        {rows.map(row => (
          <div className="expense-form__chip-row" key={row[0]}>
            {row.map(name => (
              <button
                type="button"
                key={name}
                className={`expense-form__chip ${value === name ? 'is-selected' : ''}`}
                aria-pressed={value === name}
                onClick={() => onChange(name)}
              >
                {value === name && <span className="icon expense-form__chip-check" />}
                {name}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
