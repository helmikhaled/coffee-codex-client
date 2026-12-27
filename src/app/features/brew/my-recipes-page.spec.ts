import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { UserFacade } from '../../core/user/user.facade';
import { MemberRecipesApiService } from './member-recipes-api.service';
import { MyRecipesPage } from './my-recipes-page';

const recipe = (id: number, over: object = {}) => ({
  id: `r${id}`,
  title: `Latte ${id}`,
  category: 'Classic',
  thumbnailUrl: null,
  status: 'Live',
  rejectionReason: null,
  ...over,
});

async function render(own: object[], url = '/') {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '', component: MyRecipesPage }]),
      {
        provide: UserFacade,
        useValue: { profile: signal({ id: 'me' }), status: signal('loaded') },
      },
      { provide: MemberRecipesApiService, useValue: { getOwn: () => of(own) } },
    ],
  });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return harness.routeNativeElement as HTMLElement;
}

describe('MyRecipesPage', () => {
  it('should say what happens to each recipe, and link only live ones', async () => {
    const root = await render([
      recipe(1),
      recipe(2, { status: 'Rejected', rejectionReason: 'How long?' }),
    ]);

    expect(root.textContent).toContain('Needs a change');
    expect(root.textContent).toContain('How long?');
    expect(root.querySelector('a[href="/r/r1"]')).toBeTruthy();
    expect(root.querySelector('a[href="/r/r2"]')).toBeNull();
    expect(root.querySelector('a[href="/brew/r2/edit"]')).toBeTruthy();
  });

  it('should show 10 at a time', async () => {
    const root = await render(
      Array.from({ length: 12 }, (_, index) => recipe(index + 1)),
      '/?page=2',
    );

    expect(root.querySelectorAll('li').length).toBe(2);
    expect(root.textContent).toContain('11–12 of 12');
  });

  it('should say when there are none yet', async () => {
    expect((await render([])).textContent).toContain('You have no recipes yet.');
  });
});
