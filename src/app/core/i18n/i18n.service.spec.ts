import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { I18nService } from './i18n.service';
import { en } from './messages.en';
import { ms } from './messages.ms';

@Component({ template: '' })
class EmptyPage {}

describe('I18nService', () => {
  let router: Router;
  let i18n: I18nService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: EmptyPage }])],
    });
    router = TestBed.inject(Router);
    i18n = TestBed.inject(I18nService);
  });

  it('should take the language from the address', async () => {
    await router.navigateByUrl('/ms/search?q=kopi');
    TestBed.tick();
    await i18n.loadTexts();
    expect(i18n.locale()).toBe('ms');
    expect(i18n.t()).toBe(ms);
    expect(document.documentElement.lang).toBe('ms');
    expect(i18n.link('/search')).toBe('/ms/search');
    expect(i18n.link('/')).toBe('/ms');

    await router.navigateByUrl('/msg');
    TestBed.tick();
    expect(i18n.t()).toBe(en);
    expect(document.documentElement.lang).toBe('en');
    expect(i18n.link('/search')).toBe('/search');
  });

  it.each([
    ['/', '/', '/ms'],
    ['/?tag=iced', '/?tag=iced', '/ms?tag=iced'],
    ['/search?q=zus', '/search?q=zus', '/ms/search?q=zus'],
    ['/ms', '/', '/ms'],
    ['/ms?tag=iced', '/?tag=iced', '/ms?tag=iced'],
    ['/ms/r/1', '/r/1', '/ms/r/1'],
    ['/admin/users', '/admin/users', '/ms'],
  ])('should give %s in both languages', async (url, english, malay) => {
    await router.navigateByUrl(url);
    expect(i18n.currentPageIn('en')).toBe(english);
    expect(i18n.currentPageIn('ms')).toBe(malay);
  });
});
