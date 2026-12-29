import { ApplicationRef } from '@angular/core';

/** How long the ready-made page may stay when something never finishes loading. */
const patience = 4000;

/**
 * The build makes the public pages, and Angular would empty them when it starts, only to load the same things again.
 * This keeps the ready-made page on the screen until the app has loaded its own, with what is true now.
 */
export function keepReadyPage(document: Document): (app: ApplicationRef) => Promise<void> {
  const root = document.querySelector<HTMLElement>('app-root');
  const view = document.defaultView!;
  let ready: HTMLElement | null = null;
  if (root?.hasAttribute('ng-server-context')) {
    ready = document.createElement('div');
    ready.append(...root.childNodes);
    root.before(ready);
    root.style.cssText =
      'position:absolute;inset:0 0 auto;height:0;overflow:hidden;visibility:hidden';
  }

  return async (app) => {
    await Promise.race([
      app.whenStable(),
      new Promise((resolve) => view.setTimeout(resolve, patience)),
    ]);
    const top = view.scrollY;
    ready?.remove();
    root?.removeAttribute('style');
    document.documentElement.classList.remove('is-changing');
    if (ready && top) {
      view.scrollTo({ top, behavior: 'instant' });
    }
  };
}
