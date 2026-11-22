'use client';
import { useRouter } from 'next/navigation';
import type { MouseEvent, ReactNode } from 'react';

const CONTROLS = 'a, button, select, input, textarea, label, summary';

/**
 * Table row that opens `href` when clicked anywhere that isn't itself a
 * control. The row's own link (first cell) stays, so keyboard and
 * screen-reader users lose nothing.
 */
export function ClickableRow({ href, className = '', children }: { href: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const open = (e: MouseEvent<HTMLTableRowElement>) => {
    if ((e.target as HTMLElement).closest(CONTROLS)) return;
    // Dragging to select text (to copy a number or name) is not a click.
    if (window.getSelection()?.toString()) return;
    if (e.metaKey || e.ctrlKey) window.open(href, '_blank', 'noopener');
    else router.push(href);
  };
  return <tr className={`${className} cursor-pointer`} onClick={open}>{children}</tr>;
}
