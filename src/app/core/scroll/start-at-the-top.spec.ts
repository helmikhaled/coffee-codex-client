import { Location } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideStartAtTheTop } from './start-at-the-top';

@Component({ template: '' })
class Page {}

describe('provideStartAtTheTop', () => {
  const scrollTo = vi.fn();
  let router: Router;

  beforeEach(async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(scrollTo);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'recipes', component: Page },
          { path: 'manifesto', component: Page },
        ]),
        provideStartAtTheTop(),
      ],
    });
    router = TestBed.inject(Router);
    await RouterTestingHarness.create('/recipes');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    scrollTo.mockReset();
  });

  it('leaves the first page where the browser put it', () => {
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('starts another page at the top', async () => {
    await router.navigateByUrl('/manifesto');

    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'instant' });
  });

  it('stays in place for a filter on the same page', async () => {
    await router.navigateByUrl('/recipes?category=Classic');

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('stays in place when the page asks for it', async () => {
    await router.navigateByUrl('/manifesto', { scroll: 'manual' });

    expect(scrollTo).not.toHaveBeenCalled();
  });

  describe('going back', () => {
    let height: number;
    /** Angular asks for frames too. */
    let frames: Map<number, FrameRequestCallback>;

    const nextFrame = () => {
      const due = [...frames.values()];
      frames.clear();
      due.forEach((callback) => callback(0));
    };

    beforeEach(async () => {
      frames = new Map();
      let id = 0;
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
        frames.set(++id, callback);
        return id;
      });
      vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((handle) => {
        frames.delete(handle);
      });
      height = 900;
      vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(() => height);
      let top = 700;
      vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => top);
      scrollTo.mockImplementation((to: { top: number }) => (top = Math.min(to.top, height)));
      router.setUpLocationChangeListener();
      await router.navigateByUrl('/manifesto');
      expect(window.scrollY).toBe(0);
    });

    const goBack = async () => {
      TestBed.inject(Location).back();
      await vi.waitFor(() => expect(router.url).toBe('/recipes'));
    };

    it('returns to where the page was', async () => {
      await goBack();

      expect(window.scrollY).toBe(700);
    });

    it('waits for a page that is still loading', async () => {
      height = 200;
      await goBack();
      expect(window.scrollY).toBe(200);

      height = 900;
      nextFrame();

      expect(window.scrollY).toBe(700);
    });

    it('stops waiting when the person scrolls', async () => {
      height = 200;
      await goBack();

      window.dispatchEvent(new Event('wheel'));
      height = 900;
      nextFrame();

      expect(window.scrollY).toBe(200);
    });
  });
});
