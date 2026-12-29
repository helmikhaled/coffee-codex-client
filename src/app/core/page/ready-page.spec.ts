import { ApplicationRef } from '@angular/core';
import { keepReadyPage } from './ready-page';

describe('keepReadyPage', () => {
  const app = (stable: Promise<void>) => ({ whenStable: () => stable }) as ApplicationRef;
  const words = () => document.body.textContent?.trim();

  afterEach(() => vi.useRealTimers());

  it('should keep the page of the build until the app has loaded', async () => {
    document.body.innerHTML = '<app-root ng-server-context="ssg"><p>Ready</p></app-root>';
    document.documentElement.classList.add('is-changing');
    const showApp = keepReadyPage(document);
    const root = document.querySelector<HTMLElement>('app-root')!;
    expect(words()).toBe('Ready');
    expect(root.childNodes).toHaveLength(0);
    expect(root.style.visibility).toBe('hidden');

    let finish = () => {};
    const done = showApp(app(new Promise((resolve) => (finish = resolve))));
    root.innerHTML = '<p>Now</p>';
    expect(words()).toBe('ReadyNow');

    finish();
    await done;
    expect(words()).toBe('Now');
    expect(root.hasAttribute('style')).toBe(false);
    expect(document.documentElement.classList.contains('is-changing')).toBe(false);
  });

  it('should show the app when something never finishes loading', async () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<app-root ng-server-context="ssg"><p>Ready</p></app-root>';
    const done = keepReadyPage(document)(app(new Promise(() => {})));
    await vi.advanceTimersByTimeAsync(4000);
    await done;

    expect(words()).toBe('');
  });

  it('should do nothing for a page that is made in the browser', () => {
    document.body.innerHTML = '<app-root></app-root>';
    keepReadyPage(document);

    expect(document.body.innerHTML).toBe('<app-root></app-root>');
  });
});
