import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CupDto } from '../../contracts/cups.dto';
import { LOAD_CUP_PICTURE, ShareCup } from './share-cup';

const cup = {
  id: 'c',
  drink: 'Dirty Latte',
  place: 'Kopi Sudut',
  area: 'SS2',
  addOns: ['OatMilk'],
  quickNotes: ['Smooth'],
  score: 9.4,
  note: 'With Siti',
  price: 12,
} as unknown as CupDto;

describe('ShareCup', () => {
  it('should show the picture before it is shared, without the note or the price', async () => {
    const file = new File(['x'], 'coffee-codex.jpg', { type: 'image/jpeg' });
    const drawCup = vi.fn().mockResolvedValue(file);
    URL.createObjectURL = () => 'blob:picture';
    URL.revokeObjectURL = () => undefined;
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LOAD_CUP_PICTURE, useValue: async () => ({ drawCup }) },
      ],
    });
    const fixture = TestBed.createComponent(ShareCup);
    fixture.componentRef.setInput('cup', cup);
    const root = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve, 20));
      fixture.detectChanges();
    };
    try {
      await settle();
      TestBed.inject(HttpTestingController)
        .expectOne((request) => request.url.endsWith('/areas'))
        .flush([{ slug: 'ss2', name: 'SS2' }]);
      root.querySelector('button')!.click();
      await settle();
      expect(root.querySelector('img')?.getAttribute('src')).toBe('blob:picture');
      expect(share).not.toHaveBeenCalled();
      expect(drawCup.mock.calls[0][0]).toEqual({
        drink: 'Dirty Latte',
        slug: 'dirty-latte',
        addOns: 'oat milk',
        where: 'Kopi Sudut · SS2',
        score: '9.4',
        quickNotes: 'smooth',
      });

      root.querySelector('button')!.click();
      await settle();
      expect(share).toHaveBeenCalledWith({
        files: [file],
        text: `${location.origin}/drinks/dirty-latte/near/ss2?ref=share&c=cup`,
      });
    } finally {
      Reflect.deleteProperty(navigator, 'share');
      Reflect.deleteProperty(navigator, 'canShare');
    }
  });
});
