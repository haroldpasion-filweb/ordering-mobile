import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export default function ScrollableList({
  count,
  label,
  children,
}: {
  count: number;
  label: string;
  children: ReactNode;
}): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  useLayoutEffect(() => {
    const container = ref.current;
    const list = container?.querySelector('ion-list');
    const firstFive = list ? Array.from(list.children).slice(0, 5) : [];
    if (!container || !list || count <= 5 || firstFive.length < 5) return;

    const measure = () => {
      const last = firstFive[4].getBoundingClientRect();
      const top = list.getBoundingClientRect().top;
      if (last.height > 0) setHeight(last.bottom - top);
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    firstFive.forEach((item) => observer?.observe(item));
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [count, children]);

  return (
    <div
      ref={ref}
      className="cafebara-scrollable-list"
      style={count > 5 && height ? { maxHeight: height } : undefined}
      role={count > 5 ? 'region' : undefined}
      aria-label={count > 5 ? label : undefined}
      tabIndex={count > 5 ? 0 : undefined}
    >
      {children}
    </div>
  );
}
