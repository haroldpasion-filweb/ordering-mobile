import type { CustomizationGroup, DrinkSelection } from './types';

/** Starting selection: every group at its default. */
export function defaultSelection(groups: CustomizationGroup[]): DrinkSelection {
  const selection: DrinkSelection = {};
  for (const group of groups) {
    selection[group.key] = group.multiple ? [...(group.default as string[])] : (group.default as string);
  }
  return selection;
}

/** Selects or toggles one choice, returning a new selection. */
export function choose(selection: DrinkSelection, group: CustomizationGroup, value: string): DrinkSelection {
  if (!group.multiple) {
    return { ...selection, [group.key]: value };
  }
  const current = (selection[group.key] as string[] | undefined) ?? [];
  const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
  return { ...selection, [group.key]: next };
}

export function isSelected(selection: DrinkSelection, group: CustomizationGroup, value: string): boolean {
  const current = selection[group.key];
  return Array.isArray(current) ? current.includes(value) : current === value;
}

/** Price of one drink in pesos after the selection's changes; mirrors the server and never goes below zero. */
export function unitPrice(basePrice: string, groups: CustomizationGroup[], selection: DrinkSelection): number {
  let total = Number(basePrice);
  for (const group of groups) {
    for (const choice of group.choices) {
      if (isSelected(selection, group, choice.value)) {
        total += Number(choice.price);
      }
    }
  }
  return Math.max(0, total);
}
