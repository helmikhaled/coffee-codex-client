import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { AppHeader } from './app-header';

@Component({ template: '' })
class PageStub {}

describe('AppHeader', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: PageStub }])],
    });
  });

  async function linksAt(url: string) {
    await TestBed.inject(Router).navigateByUrl(url);
    const fixture = TestBed.createComponent(AppHeader);
    await fixture.whenStable();
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a'));
  }

  it('should link to the main pages and mark the current one', async () => {
    const links = await linksAt('/recipes?tag=matcha');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/',
      '/',
      '/recipes',
      '/my-list',
      '/log',
      '/search',
    ]);
    expect(
      links
        .filter((link) => link.getAttribute('aria-current'))
        .map((link) => link.textContent?.trim()),
    ).toEqual(['Recipes']);
    expect(links[5].getAttribute('aria-label')).toBe('Search cafes, drinks, recipes');
  });

  it('should stay in Malay on a Malay page', async () => {
    await TestBed.inject(I18nService).loadTexts('ms');
    const links = await linksAt('/ms');
    expect(links.every((link) => link.getAttribute('href')?.startsWith('/ms'))).toBe(true);
    expect(links[2].textContent).toContain('Resipi');
  });
});
