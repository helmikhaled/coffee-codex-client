import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { UserFacade } from '../../core/user/user.facade';
import { ReviewRecipesPage } from '../mod/review-recipes-page';
import { PhotosService } from '../photos/photos.service';
import { RecipeFormPage } from './recipe-form-page';

const recipe = {
  id: 'r1',
  title: 'Kopi Gula Apong',
  description: 'Sweet and smoky.',
  category: 'Iced',
  author: { id: 'ali', name: 'Ali', avatarUrl: null },
  brewSpecs: { difficulty: 'Beginner', timeInMinutes: 5, coffeeDoseInGrams: 18.5, coffeeYieldInGrams: null, milkInMl: null, cupSizeInMl: null },
  ingredients: [{ name: 'Kopi', quantityValue: 100, unit: 'ml' }],
  steps: [{ stepNumber: 1, instruction: 'Stir.' }],
  images: [{ id: 'old', url: 'https://photos.example/old.jpg', caption: null, order: 1 }],
  drinks: [{ id: 'd1', slug: 'kopi', name: 'Kopi' }],
  tastesLike: null,
  remixOf: null,
  ownerProfileId: 'me',
};

// Whole journeys take a while on a busy computer.
vi.setConfig({ testTimeout: 20_000 });

describe('Recipe pages for members and moderators', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  beforeEach(() => localStorage.removeItem('coffee-codex-recipe-draft'));

  async function open(path: string, url: string, component: Type<unknown>): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path, component }], withComponentInputBinding()),
        { provide: UserFacade, useValue: { profile: signal({ id: 'me', displayName: 'Ali' }) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await settle();
  }
  const root = () => harness.routeNativeElement as HTMLElement;
  const text = () => root().textContent ?? '';
  async function settle(ms = 0): Promise<void> {
    harness.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, ms));
    harness.detectChanges();
  }
  async function click(label: string): Promise<void> {
    const button = Array.from(root().querySelectorAll('button')).find((item) => item.textContent?.trim() === label);
    if (!button) {
      throw new Error(`No button "${label}"`);
    }
    button.click();
    await settle();
  }
  async function type(selector: string, value: string): Promise<void> {
    const field = root().querySelector(selector) as HTMLInputElement;
    field.value = value;
    field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input'));
    await settle();
  }
  async function answer(method: string, path: string, body: unknown, status = 200) {
    const request = http.expectOne((item) => item.method === method && item.url.endsWith(path));
    request.flush(body as object, { status, statusText: String(status) });
    await settle();
    return request.request.body;
  }
  async function fillBasics(): Promise<void> {
    await type('[formControlName=title]', ' Kopi Gula Apong ');
    await type('[formControlName=description]', 'Sweet and smoky.');
    await type('[formControlName=category]', 'Iced');
    await type('[formControlName=timeInMinutes]', '5');
  }

  it('should take a new recipe through three steps and send it for review', async () => {
    await open('brew/new', '/brew/new', RecipeFormPage);
    await click('Next');
    expect(text()).toContain('Please fill in or correct the marked fields');
    expect(root().querySelectorAll('[aria-invalid=true]').length).toBe(4);

    await fillBasics();
    await click('Next');
    await type('[formControlName=name]', 'Gula apong');
    await type('[formControlName=quantityValue]', 'some');
    await type('#step-0', 'Stir.');
    await click('Check my recipe');
    expect(text()).toContain('Step 2 of 3');
    await type('[formControlName=quantityValue]', '1,5');
    await click('Add a step');
    await type('#step-1', 'Pour over ice.');
    await click('Check my recipe');
    expect(text()).toContain('It will show your name, Ali');

    await click('Send for review');
    expect(await answer('POST', '/me/recipes', {}, 500)).toMatchObject({ title: 'Kopi Gula Apong' });
    expect(text()).toContain('Your recipe was not saved');
    await click('Send for review');
    expect(await answer('POST', '/me/recipes', { id: 'r1' })).toEqual({
      title: 'Kopi Gula Apong',
      description: 'Sweet and smoky.',
      category: 'Iced',
      difficulty: 'Beginner',
      timeInMinutes: 5,
      coffeeDoseInGrams: null,
      coffeeYieldInGrams: null,
      milkInMl: null,
      cupSizeInMl: null,
      tastesLike: '',
      remixOfId: null,
      ingredients: [{ name: 'Gula apong', quantityValue: 1.5, unit: '' }],
      steps: ['Stir.', 'Pour over ice.'],
      drinks: [],
      photos: [],
    });
    expect(text()).toContain('waiting for a moderator');
    expect(localStorage.getItem('coffee-codex-recipe-draft')).toBeNull();
  });

  it('should bring back an unfinished new recipe', async () => {
    await open('brew/new', '/brew/new', RecipeFormPage);
    await fillBasics();
    await click('Next');
    await click('Add an ingredient');
    await settle(450);
    TestBed.resetTestingModule();

    await open('brew/new', '/brew/new', RecipeFormPage);
    expect((root().querySelector('[formControlName=title]') as HTMLInputElement).value).toBe(' Kopi Gula Apong ');
    await click('Next');
    expect(root().querySelectorAll('[formControlName=name]').length).toBe(2);
  });

  it('should keep uploaded photos in the draft and drop one that is gone', async () => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:photo'), revokeObjectURL: vi.fn() }));
    await open('brew/new', '/brew/new', RecipeFormPage);
    vi.spyOn(TestBed.inject(PhotosService), 'upload').mockResolvedValueOnce('f1').mockResolvedValueOnce('f2');
    for (const id of ['f1', 'f2']) {
      const field = root().querySelector<HTMLInputElement>('input[type=file]')!;
      Object.defineProperty(field, 'files', { configurable: true, value: [new File(['x'], 'cup.png')] });
      field.dispatchEvent(new Event('change'));
      await settle();
      http.expectOne((item) => item.url.endsWith(`/me/photos/${id}`)).flush(new Blob(['x']));
    }
    TestBed.resetTestingModule();

    await open('brew/new', '/brew/new', RecipeFormPage);
    http.expectOne((item) => item.url.endsWith('/me/photos/f1')).flush(new Blob(), { status: 404, statusText: '404' });
    http.expectOne((item) => item.url.endsWith('/me/photos/f2')).flush(new Blob(['x']));
    await settle();
    expect(root().querySelectorAll('app-member-photo').length).toBe(1);

    await fillBasics();
    await click('Next');
    await type('[formControlName=name]', 'Kopi');
    await type('[formControlName=quantityValue]', '1');
    await type('#step-0', 'Stir.');
    await click('Check my recipe');
    await click('Send for review');
    expect(await answer('POST', '/me/recipes', { id: 'r1' })).toMatchObject({ photos: ['f2'] });
  });

  it('should put a recipe under a main drink and up to two more', async () => {
    await open('brew/new', '/brew/new?remix=r1', RecipeFormPage);
    await answer('GET', '/drinks', ['kopi', 'espresso', 'tonic'].map((id, index) => ({ id: `d${index + 1}`, slug: id, name: id, category: 'Other', aliases: [] })));
    await answer('GET', '/recipes/r1', recipe);
    const selects = () => Array.from(root().querySelectorAll('select')).filter((select) => select.textContent?.includes('tonic'));
    expect(selects().map((select) => select.value)).toEqual(['d1', '', '']);
    for (const [index, value] of ['d2', 'd3', 'd2'].entries()) {
      selects()[index].value = value;
      selects()[index].dispatchEvent(new Event('change'));
      await settle();
    }
    await click('Next');
    await click('Check my recipe');
    await click('Send for review');
    expect(await answer('POST', '/me/recipes', { id: 'r2' })).toMatchObject({ drinks: ['d2', 'd3'] });
  });

  it('should start a remix from the original and link back to it', async () => {
    await open('brew/new', '/brew/new?remix=r1', RecipeFormPage);
    await answer('GET', '/recipes/r1', recipe);
    expect(text()).toContain('Your version of Kopi Gula Apong');
    await click('Next');
    await click('Check my recipe');
    await click('Send for review');
    expect(await answer('POST', '/me/recipes', { id: 'r2' })).toMatchObject({ remixOfId: 'r1', coffeeDoseInGrams: 18.5, steps: ['Stir.'], photos: [] });
    expect(localStorage.getItem('coffee-codex-recipe-draft')).toBeNull();
  });

  it.each([
    ['Rejected', 'waiting for a moderator'],
    ['Live', 'Changes saved'],
  ])('should save changes to a recipe that is %s', async (status, message) => {
    await open('brew/:id/edit', '/brew/r1/edit', RecipeFormPage);
    await answer('GET', '/me/recipes/r1', { recipe, status, rejectionReason: status === 'Rejected' ? 'How long?' : null, updatedAt: 'x' });
    expect(text().includes('How long?')).toBe(status === 'Rejected');
    await click('Next');
    await click('Check my recipe');
    await click('Save changes');
    expect(await answer('PUT', '/me/recipes/r1', null)).toMatchObject({ title: 'Kopi Gula Apong', remixOfId: null, photos: ['old'] });
    expect(text()).toContain(message);
  });

  it('should lead a moderator back to the review after changing a recipe of someone else', async () => {
    await open('brew/:id/edit', '/brew/r1/edit', RecipeFormPage);
    await answer('GET', '/me/recipes/r1', { recipe: { ...recipe, ownerProfileId: 'siti' }, status: 'Pending', rejectionReason: null, updatedAt: 't' });

    expect(root().querySelector('a[href="/admin/recipes"]')?.textContent).toContain('Back to review');
  });

  it('should approve, need a reason to reject, and show a recipe again when it changed', async () => {
    const waiting = (id: string, title: string) => ({ recipe: { ...recipe, id, title }, status: 'Pending', rejectionReason: null, updatedAt: `t-${id}` });
    await open('mod', '/mod', ReviewRecipesPage);
    await answer('GET', '/mod/recipes', [waiting('r1', 'First'), waiting('r2', 'Second')]);

    await click('Approve');
    expect(await answer('POST', '/mod/recipes/r1/review', null)).toEqual({ approve: true, reason: null, updatedAt: 't-r1' });
    expect(text()).toContain('First was approved.');

    await click('Reject');
    const send = () => Array.from(root().querySelectorAll('button')).find((item) => item.textContent?.includes('send reason'))!;
    expect(send().disabled).toBe(true);
    await type('textarea', ' How long? ');
    await click('Reject and send reason');
    expect(await answer('POST', '/mod/recipes/r2/review', {}, 409)).toEqual({ approve: false, reason: 'How long?', updatedAt: 't-r2' });
    expect(text()).toContain('Second has just changed');
    await answer('GET', '/mod/recipes', []);
    expect(text()).toContain('Nothing to review');
  });
});
