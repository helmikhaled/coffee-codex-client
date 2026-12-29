import { isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  DOCUMENT,
  EnvironmentProviders,
  inject,
  PLATFORM_ID,
  provideEnvironmentInitializer,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';

/** How long going back waits for a page to be as long as it was. */
const patience = 3000;
/** The person takes over. */
const takeovers = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

const toPath = (url: string) => url.split(/[?#]/)[0];

/**
 * A new page starts at its top, and going back returns to where the page was. The router can do this too, but then every
 * filter would jump to the top, and going back would stop short on a page that is still loading.
 * `scroll: 'manual'` keeps the position.
 */
export function provideStartAtTheTop(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    const router = inject(Router);
    const view = inject(DOCUMENT).defaultView;
    if (!view || !isPlatformBrowser(inject(PLATFORM_ID))) {
      return;
    }

    const positions = new Map<number, { path: string; top: number }>();
    let shown: { id: number; path: string } | null = null;
    let stopWaiting = () => {};

    const scrollTo = (top: number) => view.scrollTo({ top, behavior: 'instant' });

    /** Lists load after the page opens, so it can be too short at first. */
    const returnTo = (top: number) => {
      const until = Date.now() + patience;
      let height = 0;
      let frame = 0;
      const step = () => {
        const { scrollHeight } = view.document.documentElement;
        if (scrollHeight !== height) {
          height = scrollHeight;
          scrollTo(top);
        }
        if (view.scrollY >= top - 1 || Date.now() > until) {
          stopWaiting();
        } else {
          frame = view.requestAnimationFrame(step);
        }
      };
      stopWaiting = () => {
        view.cancelAnimationFrame(frame);
        takeovers.forEach((name) => view.removeEventListener(name, stopWaiting));
        stopWaiting = () => {};
      };
      takeovers.forEach((name) => view.addEventListener(name, stopWaiting, { passive: true }));
      step();
    };

    // The browser would move the page before it changes. It still does so after a reload.
    const setRestoration = (value: ScrollRestoration) => () =>
      (view.history.scrollRestoration = value);
    const [byBrowser, byApp] = [setRestoration('auto'), setRestoration('manual')];
    byApp();
    view.addEventListener('pagehide', byBrowser);
    view.addEventListener('pageshow', byApp);
    inject(DestroyRef).onDestroy(() => {
      stopWaiting();
      byBrowser();
      view.removeEventListener('pagehide', byBrowser);
      view.removeEventListener('pageshow', byApp);
    });

    let earlier: { path: string; top: number } | undefined;
    router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        stopWaiting();
        if (shown) {
          positions.set(shown.id, { path: shown.path, top: view.scrollY });
        }
        earlier = positions.get(event.restoredState?.navigationId ?? -1);
      } else if (event instanceof NavigationEnd) {
        const path = toPath(event.urlAfterRedirects);
        const isNew = shown !== null && shown.path !== path;
        shown = { id: event.id, path };
        // The ids start again after a reload, so an older one can belong to another page.
        if (earlier?.path === path) {
          returnTo(earlier.top);
        } else if (isNew && router.currentNavigation()?.extras.scroll !== 'manual') {
          scrollTo(0);
        }
      }
    });
  });
}
