import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describePage, PageDescription, pageTitle, shorten } from './describe-page';

const page = signal<PageDescription | null | undefined>(undefined);

@Component({ template: '' })
class SomePage {
  constructor() {
    describePage(page);
  }
}

describe('describePage', () => {
  const content = (selector: string) => {
    const element = document.head.querySelector(selector);
    return element?.getAttribute('content') ?? element?.getAttribute('href') ?? null;
  };
  const open = async (description: PageDescription | null | undefined) => {
    page.set(description);
    const fixture = TestBed.createComponent(SomePage);
    await fixture.whenStable();
    return fixture;
  };
  const piccolo = {
    path: '/drinks/piccolo',
    title: 'Best Piccolo',
    description: 'A small, strong latte.',
    image: { url: 'https://api/piccolo.jpg', width: 1200, height: 630 },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: SomePage }])],
    });
    document.head.innerHTML =
      '<title>Coffee Codex</title><meta data-page name="robots" content="noindex">';
  });

  it('should describe the page and let search engines in', async () => {
    await open(piccolo);

    expect(document.title).toBe('Best Piccolo | Coffee Codex');
    expect(content('meta[name="robots"]')).toBeNull();
    expect(content('meta[name="description"]')).toBe('A small, strong latte.');
    expect(content('link[rel="canonical"]')).toBe('https://www.coffeecodex.my/drinks/piccolo');
    expect(content('link[hreflang="ms"]')).toBe('https://www.coffeecodex.my/ms/drinks/piccolo');
    expect(content('meta[property="og:image"]')).toBe('https://api/piccolo.jpg');
  });

  it('should name the Malay page as its own', async () => {
    await TestBed.inject(Router).navigateByUrl('/ms');
    await open({ ...piccolo, path: '/' });

    expect(content('link[rel="canonical"]')).toBe('https://www.coffeecodex.my/ms');
    expect(content('link[hreflang="en"]')).toBe('https://www.coffeecodex.my/');
  });

  it('should leave everything as it is while the page loads', async () => {
    document.title = 'Made by the build';
    document.head.querySelector('meta')?.remove();
    await open(undefined);

    expect(document.title).toBe('Made by the build');
    expect(content('meta[name="robots"]')).toBeNull();
  });

  it('should keep a page that does not exist out of search engines', async () => {
    await open(piccolo);
    await open(null);

    expect(document.title).toBe('Coffee Codex');
    expect(content('meta[name="robots"]')).toBe('noindex');
    expect(content('link[rel="canonical"]')).toBeNull();
  });

  it('should forget the page once it closes', async () => {
    (await open(piccolo)).destroy();

    expect(document.title).toBe('Coffee Codex');
    expect(document.head.querySelectorAll('[data-page]')).toHaveLength(1);
    expect(content('meta[name="robots"]')).toBe('noindex');
  });

  it('should not let the words of a recipe close its data', async () => {
    const name = '</script><img src=x onerror=alert(1)>';
    await open({ ...piccolo, data: (url) => ({ name, url }) });

    const text = document.head.querySelector('script')!.textContent;
    expect(text).not.toContain('<');
    expect(JSON.parse(text)).toEqual({ name, url: 'https://www.coffeecodex.my/drinks/piccolo' });
  });

  it('should not say the name of the site twice', () => {
    expect(pageTitle('The Coffee Codex Manifesto')).toBe('The Coffee Codex Manifesto');
  });

  it('should cut a long text between words', () => {
    expect(shorten('Short.')).toBe('Short.');
    expect(shorten('One two, three four', 12)).toBe('One two…');
  });
});
