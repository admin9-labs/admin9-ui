const enabledItems = 'button:not(:disabled), [role="menuitemradio"]:not(:disabled):not([aria-disabled="true"])';

export function useMenuFocus() {
  let pointerClick = false;
  const triggerEvents = {
    clickCapture: (event: MouseEvent) => {
      pointerClick = event.detail > 0;
    },
    keydown: () => {
      pointerClick = false;
    },
  };
  const focusPanel = (panel?: HTMLElement) => {
    if (!panel) return;
    const items = Array.from(panel.querySelectorAll<HTMLElement>(`input:not(:disabled):not([readonly]), ${enabledItems}`));
    const current = items.find((item) => item.getAttribute('aria-checked') === 'true');
    (pointerClick ? panel : current ?? items[0] ?? panel).focus({ preventScroll: true });
  };
  return { triggerEvents, focusPanel };
}

export function navigateMenu(event: KeyboardEvent) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  const items = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(enabledItems));
  if (!items.length) return;
  event.preventDefault();
  const current = items.indexOf(document.activeElement as HTMLElement);
  let next = event.key === 'ArrowDown' ? current + 1 : Math.max(0, current) - 1;
  if (event.key === 'Home') next = 0;
  if (event.key === 'End') next = items.length - 1;
  items[(next + items.length) % items.length].focus();
}
