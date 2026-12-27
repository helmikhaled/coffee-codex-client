import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { paged, Pager } from './pager';

const all = signal<number[]>([]);

@Component({
  selector: 'app-list-stub',
  imports: [Pager],
  template: `
    <p>{{ list.items().join(' ') }}</p>
    <app-pager [page]="list.page()" [size]="list.size" [total]="list.total()" />
  `,
})
class ListStub {
  protected readonly list = paged(all, 10);
}

describe('Pager', () => {
  async function open(url: string, count: number) {
    all.set(Array.from({ length: count }, (_, index) => index + 1));
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'list', component: ListStub }])],
    });
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const harness = await RouterTestingHarness.create(url);
    const root = harness.routeNativeElement as HTMLElement;
    return {
      harness,
      items: () => root.querySelector('p')!.textContent,
      slots: () => Array.from(root.querySelectorAll('nav div > *'), (item) => item.textContent),
      current: () => root.querySelector('[aria-current=page]')?.textContent,
      root,
      async click(label: string) {
        root.querySelector<HTMLElement>(`a[aria-label="${label}"]`)!.click();
        await harness.fixture.whenStable();
        harness.detectChanges();
      },
    };
  }
  afterEach(() => vi.restoreAllMocks());

  it('should show nothing for one page', async () => {
    const { root, items } = await open('/list', 10);

    expect(items()).toContain('10');
    expect(root.querySelector('nav')).toBeNull();
  });

  it('should keep the page in the address, next to what else is there', async () => {
    const { items, current, click, root } = await open('/list?tag=iced', 21);
    await click('Next page');
    await click('Next page');

    expect(TestBed.inject(Router).url).toBe('/list?tag=iced&page=3');
    expect(items()).toBe('21');
    expect(current()).toBe('3');
    expect(root.querySelector('nav p')?.textContent).toBe('21–21 of 21');
    expect(window.scrollTo).toHaveBeenCalledTimes(2);

    await click('Page 1');
    expect(TestBed.inject(Router).url).toBe('/list?tag=iced');
  });

  it('should leave gaps when there are many pages', async () => {
    const { slots, click } = await open('/list', 95);
    expect(slots()).toEqual(['←', '1', '2', '3', '…', '10', '→']);

    await click('Page 3');
    await click('Next page');
    expect(slots()).toEqual(['←', '1', '…', '4', '…', '10', '→']);

    await click('Page 10');
    expect(slots()).toEqual(['←', '1', '…', '8', '9', '10', '→']);
  });

  it('should show the last page when the list became shorter, or the address asks for too much', async () => {
    const { items, current, harness } = await open('/list?page=99', 11);
    expect(items()).toBe('11');

    all.set([1, 2]);
    harness.detectChanges();
    expect(items()).toBe('1 2');
    expect(current()).toBeUndefined();
  });

  it.each(['0', '-1', 'x', '1.5'])('should start at the first page for ?page=%s', async (page) => {
    expect((await open(`/list?page=${page}`, 11)).current()).toBe('1');
  });
});
