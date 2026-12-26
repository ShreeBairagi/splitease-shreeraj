import { EXPENSE_CATEGORIES } from '../../../../shared/splits.js';

// Expense categories (the list lives in shared/splits.js so the server accepts the same ones)
// and the icon shown for each (files in public/assets). Figma uses the bag icon for both
// Shopping and Miscellaneous.
export const CATEGORIES = EXPENSE_CATEGORIES;

const CATEGORY_ICONS = {
  Accommodation: 'category-accommodation.svg',
  Food: 'category-food.svg',
  Transport: 'category-transport.svg',
  Activities: 'category-activities.svg',
  Shopping: 'category-misc.svg',
  Miscellaneous: 'category-misc.svg',
};

export const iconFor = category => CATEGORY_ICONS[category] || CATEGORY_ICONS.Miscellaneous;
