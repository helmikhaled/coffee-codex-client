import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { UserFacade } from '../../core/user/user.facade';
import { RecipeDetailDto } from '../../contracts/recipe-detail.dto';
import { environment } from '../../../environments/environment';
import { RecipePage } from './recipe-page';

describe('RecipePage', () => {
  let httpController: HttpTestingController;
  const profile = signal<{ id: string } | null>(null);
  const isModerator = signal(false);
  const recipesEndpoint = `${environment.apiBaseUrl.replace(/\/+$/, '')}/recipes`;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: UserFacade, useValue: { profile, isModerator } },
      ],
    }).compileComponents();

    httpController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpController.verify();
  });

  it('should request recipe detail when route id input is provided', async () => {
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', 'dirty-matcha');

    fixture.detectChanges();

    const request = expectRecipeDetailRequest('dirty-matcha');
    request.flush(createRecipeDetail('dirty-matcha'));

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('Dirty Matcha');
  });

  it.each([
    ['5e3b7a4c-9c44-4f77-a2b1-8a3d6e0f5565', '/drinks/dirty-latte'],
    ['some-other-recipe', null],
  ])('should lead from a recipe of the first version to its drink: %s', async (id, drinkPage) => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
    expectRecipeDetailRequest(id).flush(null, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));

    if (drinkPage) {
      expect(navigate).toHaveBeenCalledExactlyOnceWith(drinkPage, { replaceUrl: true });
    } else {
      expect(navigate).not.toHaveBeenCalled();
    }
  });

  it('should open a recipe of the first version while it exists', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const id = '5e3b7a4c-9c44-4f77-a2b1-8a3d6e0f5565';
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
    expectRecipeDetailRequest(id).flush(createRecipeDetail(id));
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));

    expect(navigate).not.toHaveBeenCalled();
  });

  it('should offer brewing it to everyone, and editing it to its author or a moderator', async () => {
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', 'dirty-matcha');
    fixture.detectChanges();
    expectRecipeDetailRequest('dirty-matcha').flush(
      createRecipeDetail('dirty-matcha', { homeBrews: 3, ownerProfileId: 'ali', remixOf: { id: 'r9', title: 'Matcha' }, tastesLike: 'Dirty' }),
    );
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const hasLink = (href: string) => !!root.querySelector(`a[href="${href}"]`);

    expect(root.textContent).toContain('Brewed at home 3 times');
    expect(root.textContent).toContain('Tastes like Dirty');
    expect(hasLink('/r/r9')).toBe(true);
    expect(hasLink('/log?recipe=dirty-matcha')).toBe(true);
    expect(hasLink('/brew/dirty-matcha/edit')).toBe(false);

    profile.set({ id: 'siti' });
    fixture.detectChanges();
    expect(hasLink('/brew/dirty-matcha/edit')).toBe(false);
    profile.set({ id: 'ali' });
    fixture.detectChanges();
    expect(hasLink('/brew/dirty-matcha/edit')).toBe(true);
    profile.set({ id: 'mod' });
    isModerator.set(true);
    fixture.detectChanges();
    expect(hasLink('/brew/dirty-matcha/edit')).toBe(true);
    profile.set(null);
    isModerator.set(false);
  });

  it('should render images, specs, ingredients, steps, and metadata sections', async () => {
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', 'dirty-matcha');

    fixture.detectChanges();

    expectRecipeDetailRequest('dirty-matcha').flush(createRecipeDetail('dirty-matcha'));

    await fixture.whenStable();
    fixture.detectChanges();

    const content = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(content).toContain('Brew profile');
    expect(content).toContain('What you need');
    expect(content).toContain('Steps');
    expect(content).toContain('Notes');
    expect(content).toContain('Matcha Powder');
    expect(content).toContain('Whisk matcha with hot water.');
    expect(content).toContain('Coffee Codex');
    expect(content).toContain('Brewed 1,200 times before the relaunch');

    const heroImage = (fixture.nativeElement as HTMLElement).querySelector('img[alt="Dirty Matcha Hero"]');
    expect(heroImage).toBeTruthy();
  });

  it('should render carousel pagination and navigate images from pagination dots', async () => {
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', 'dirty-matcha');

    fixture.detectChanges();

    expectRecipeDetailRequest('dirty-matcha').flush(createRecipeDetail('dirty-matcha'));

    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const pagination = root.querySelector('[aria-label="Recipe image pagination"]');
    expect(pagination).toBeTruthy();

    const dots = Array.from(pagination?.querySelectorAll('button') ?? []) as HTMLButtonElement[];
    expect(dots.length).toBe(2);

    dots[1].click();
    fixture.detectChanges();

    const activeHeroImage = root.querySelector('img');
    expect(activeHeroImage?.getAttribute('src')).toContain('dirty-matcha-side.jpg');
  });

  it('should start with the name when the recipe has no images', async () => {
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', 'no-images');

    fixture.detectChanges();

    expectRecipeDetailRequest('no-images').flush(createRecipeDetail('no-images', { images: [] }));

    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1')).not.toBeNull();
    expect(root.querySelector('app-recipe-hero-media')).toBeNull();
  });

  it('should hide carousel controls when recipe has only one image', async () => {
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', 'single-image');

    fixture.detectChanges();

    expectRecipeDetailRequest('single-image').flush(
      createRecipeDetail('single-image', {
        images: [{ id: 'https://images.example.com/single-image.jpg', url: 'https://images.example.com/single-image.jpg', caption: 'Single Image', order: 1 }],
      }),
    );

    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('button[aria-label="Previous image"]')).toBeNull();
    expect(root.querySelector('button[aria-label="Next image"]')).toBeNull();
    expect(root.querySelector('[aria-label="Recipe image pagination"]')).toBeNull();
  });

  it('should hide coffee dose and yield fields when brew specs are null', async () => {
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', 'matcha-latte');

    fixture.detectChanges();

    expectRecipeDetailRequest('matcha-latte').flush(
      createRecipeDetail('matcha-latte', {
        brewSpecs: {
          coffeeDoseInGrams: null,
          coffeeYieldInGrams: null,
          milkInMl: 180,
          cupSizeInMl: 320,
          difficulty: 'Beginner',
          timeInMinutes: 6,
        },
      }),
    );

    await fixture.whenStable();
    fixture.detectChanges();

    const content = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(content).not.toContain('Dose');
    expect(content).not.toContain('Yield');
    expect(content).toContain('Milk');
    expect(content).toContain('Cup Size');
  });

  it('should render error state and retry successfully', async () => {
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', 'dirty-matcha');

    fixture.detectChanges();

    expectRecipeDetailRequest('dirty-matcha').flush('Server error', { status: 500, statusText: 'Server Error' });

    await fixture.whenStable();
    fixture.detectChanges();

    const contentAfterError = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(contentAfterError).toContain('Recipe details did not load.');

    const retryButton = findButton(fixture.nativeElement as HTMLElement, 'Try Again');
    expect(retryButton).toBeTruthy();
    retryButton?.click();

    const retryRequest = expectRecipeDetailRequest('dirty-matcha');
    retryRequest.flush(createRecipeDetail('dirty-matcha'));

    await fixture.whenStable();
    fixture.detectChanges();

    const contentAfterRetry = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(contentAfterRetry).toContain('Dirty Matcha');
    expect(contentAfterRetry).not.toContain('Recipe details did not load.');
  });

  it('should open the share menu on a phone', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    try {
      const fixture = TestBed.createComponent(RecipePage);
      fixture.componentRef.setInput('id', 'dirty-matcha');
      fixture.detectChanges();
      expectRecipeDetailRequest('dirty-matcha').flush(createRecipeDetail('dirty-matcha'));
      await fixture.whenStable();
      fixture.detectChanges();

      findButton(fixture.nativeElement as HTMLElement, 'Share')?.click();
      expect(share).toHaveBeenCalledWith({
        title: 'Dirty Matcha',
        url: expect.stringMatching(/\/r\/dirty-matcha\?ref=share&c=recipe$/),
      });
    } finally {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(navigator, 'share');
    }
  });

  it('should load another recipe when the route id changes', async () => {
    const fixture = TestBed.createComponent(RecipePage);
    fixture.componentRef.setInput('id', 'dirty-matcha');

    fixture.detectChanges();

    expectRecipeDetailRequest('dirty-matcha').flush(createRecipeDetail('dirty-matcha'));
    await fixture.whenStable();

    fixture.componentRef.setInput('id', 'orange-americano');
    fixture.detectChanges();

    expectRecipeDetailRequest('orange-americano').flush(
      createRecipeDetail('orange-americano', { title: 'Orange Americano' }),
    );

    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('Orange Americano');
  });

  function expectRecipeDetailRequest(id: string) {
    const encodedId = encodeURIComponent(id);
    return httpController.expectOne((req) => req.method === 'GET' && req.url === `${recipesEndpoint}/${encodedId}`);
  }
});

function findButton(root: HTMLElement, label: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll('button')).find((button) => button.textContent?.includes(label)) as
    | HTMLButtonElement
    | undefined;
}

function createRecipeDetail(id: string, overrides?: Partial<RecipeDetailDto>): RecipeDetailDto {
  return {
    id,
    title: 'Dirty Matcha',
    description: 'Layered espresso and matcha drink.',
    category: 'Modern',
    brewCount: 1200,
    author: {
      id: 'author-1',
      name: 'Coffee Codex',
      avatarUrl: 'https://images.example.com/authors/coffee-codex.jpg',
    },
    brewSpecs: {
      coffeeDoseInGrams: 18,
      coffeeYieldInGrams: 36,
      milkInMl: 150,
      cupSizeInMl: 300,
      difficulty: 'Beginner',
      timeInMinutes: 7,
    },
    ingredients: [
      { name: 'Matcha Powder', quantityValue: 2, unit: 'g' },
      { name: 'Milk', quantityValue: 150, unit: 'ml' },
    ],
    steps: [
      { order: 1, instruction: 'Whisk matcha with hot water.' },
      { order: 2, instruction: 'Add milk to a glass with ice.' },
      { order: 3, instruction: 'Pour espresso on top.' },
    ],
    images: [
      { id: 'https://images.example.com/dirty-matcha-hero.jpg', url: 'https://images.example.com/dirty-matcha-hero.jpg', caption: 'Dirty Matcha Hero', order: 1 },
      { id: 'https://images.example.com/dirty-matcha-side.jpg', url: 'https://images.example.com/dirty-matcha-side.jpg', caption: 'Dirty Matcha Side', order: 2 },
    ],
    tags: ['matcha', 'iced'],
    homeBrews: 0,
    tastesLike: null,
    remixOf: null,
    drink: null,
    drinks: [],
    rating: null,
    raters: 0,
    ownerProfileId: null,
    ...overrides,
  };
}
