import { expect, test } from 'vitest';

import { choose, defaultSelection, isSelected, unitPrice } from './drinkOptions';
import type { CustomizationGroup } from './types';

const groups: CustomizationGroup[] = [
  {
    key: 'size',
    label: 'Size',
    multiple: false,
    default: 'medium',
    choices: [
      { value: 'small', label: 'Small', price: '-10.00' },
      { value: 'medium', label: 'Medium', price: '0.00' },
      { value: 'large', label: 'Large', price: '20.00' },
    ],
  },
  {
    key: 'extras',
    label: 'Extras',
    multiple: true,
    default: [],
    choices: [
      { value: 'shot', label: 'Extra shot', price: '25.00' },
      { value: 'caramel', label: 'Caramel drizzle', price: '10.00' },
    ],
  },
];

test('starts at the defaults and prices them at the listed price', () => {
  const selection = defaultSelection(groups);
  expect(selection).toEqual({ size: 'medium', extras: [] });
  expect(unitPrice('100.00', groups, selection)).toBe(100);
});

test('single groups replace and multi groups toggle', () => {
  let selection = defaultSelection(groups);
  selection = choose(selection, groups[0], 'large');
  selection = choose(selection, groups[1], 'shot');
  selection = choose(selection, groups[1], 'caramel');
  expect(unitPrice('100.00', groups, selection)).toBe(155);
  selection = choose(selection, groups[1], 'shot');
  expect(isSelected(selection, groups[1], 'shot')).toBe(false);
  expect(unitPrice('100.00', groups, selection)).toBe(130);
});

test('never goes below zero', () => {
  const selection = choose(defaultSelection(groups), groups[0], 'small');
  expect(unitPrice('5.00', groups, selection)).toBe(0);
});
