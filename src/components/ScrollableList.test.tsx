import { fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { expect, test, vi } from 'vitest';

import ScrollableList from './ScrollableList';

test('limits the region to five variable-height rows and remeasures changes', () => {
  const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const height = Number(this.getAttribute('data-bottom') ?? 0);
    return new DOMRect(0, 0, 100, height);
  });
  const rows = (lastBottom: number) =>
    createElement(
      'ion-list',
      null,
      Array.from({ length: 6 }, (_, index) =>
        createElement(
          'div',
          { key: index, 'data-bottom': index === 4 ? lastBottom : (index + 1) * 20 },
          `Row ${index + 1}`,
        ),
      ),
    );
  const { container, rerender, unmount } = render(
    <ScrollableList count={6} label="History">
      {rows(135)}
    </ScrollableList>,
  );
  const region = container.querySelector('[role="region"]') as HTMLElement;
  expect(region.style.maxHeight).toBe('135px');
  expect(region.tabIndex).toBe(0);

  rerender(
    <ScrollableList count={6} label="History">
      {rows(160)}
    </ScrollableList>,
  );
  expect(region.style.maxHeight).toBe('160px');
  fireEvent(window, new Event('resize'));
  rerender(
    <ScrollableList count={5} label="History">
      {rows(160)}
    </ScrollableList>,
  );
  expect(region.style.maxHeight).toBe('');
  expect(region.hasAttribute('tabindex')).toBe(false);
  unmount();
  rect.mockRestore();
});
