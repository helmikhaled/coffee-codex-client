import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ScorerDto, YoungScoreDto } from '../../contracts/reports.dto';
import { YoungScoresPage } from './young-scores-page';

const person = (id: string): ScorerDto => ({
  id,
  name: `Taster ${id}`,
  joinedAt: '2026-12-26T00:00:00Z',
  cups: 1,
});
const score = (drink: string, people: ScorerDto[]): YoungScoreDto => ({
  placeId: 'p1',
  place: 'Kopi One',
  area: 'Bangsar',
  drink,
  rating: 9,
  raters: 3,
  people,
});

describe('YoungScoresPage', () => {
  it('should leave a person out everywhere, and count them again', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(YoungScoresPage);
    const root = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    };
    const buttons = (label: string) =>
      Array.from(root.querySelectorAll('button')).filter((item) =>
        item.textContent?.includes(label),
      );
    await settle();
    http
      .expectOne((request) => request.url.endsWith('/mod/young-scores'))
      .flush({
        scores: [score('Latte', [person('1'), person('2')]), score('Kopi', [person('1')])],
        leftOut: [],
      });
    await settle();
    expect(root.textContent).toContain('Latte at Kopi One');

    buttons('Leave out')[0].click();
    const request = http.expectOne((item) => item.url.endsWith('/mod/members/1/left-out'));
    expect(request.request.body).toEqual({ isLeftOut: true });
    request.flush(null);
    await settle();
    expect(root.textContent).toContain('Taster 1’s scores no longer count.');
    expect(root.textContent).not.toContain('Kopi at Kopi One');
    expect(buttons('Leave out')).toHaveLength(1);

    buttons('Count again')[0].click();
    const back = http.expectOne((item) => item.url.endsWith('/mod/members/1/left-out'));
    expect(back.request.body).toEqual({ isLeftOut: false });
    back.flush(null);
    await settle();
    expect(buttons('Count again')).toHaveLength(0);
  });
});
