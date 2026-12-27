import { ComparisonAnswerDto, Reaction } from '../../contracts/cups.dto';
import { placeCup, scoreCup } from './cup-ranking';

/** The same cases as RankingRulesTest in the API. */
describe('cup ranking', () => {
  const ids = (count: number) => Array.from({ length: count }, (_, i) => `c${i}`);
  function play(band: string[], answer: (index: number) => ComparisonAnswerDto['result']) {
    const answers: ComparisonAnswerDto[] = [];
    for (;;) {
      const step = placeCup(band, answers);
      if (!step.compareWith) {
        return [step.position, answers.length];
      }
      answers.push({ otherId: step.compareWith, result: answer(band.indexOf(step.compareWith)) });
    }
  }

  it('should find every position among up to 7 cups in 3 questions', () => {
    for (let count = 0; count <= 7; count++) {
      for (let wanted = 0; wanted <= count; wanted++) {
        const [position, asked] = play(ids(count), (index) => (index < wanted ? 'Worse' : 'Better'));
        expect(position).toBe(wanted);
        expect(asked).toBeLessThanOrEqual(3);
      }
    }
  });

  it('should stop after 3 questions, and put a tie directly above', () => {
    expect(play(ids(100), () => 'Better')).toEqual([6, 3]);
    expect(play(ids(5), () => 'Tie')).toEqual([2, 1]);
  });

  it('should ask again when an answer no longer fits', () => {
    expect(placeCup(ids(3), [{ otherId: 'c1', result: 'Worse' }, { otherId: 'gone', result: 'Better' }])).toEqual({
      position: null,
      compareWith: 'c2',
      accepted: 1,
    });
  });

  it.each<[Reaction, number, number, number]>([
    ['Loved', 0, 1, 8.4],
    ['Fine', 0, 1, 5],
    ['NotForMe', 0, 1, 1.7],
    ['Loved', 0, 3, 9.5],
    ['Loved', 2, 3, 7.3],
  ])('should score %s at %i of %i as %f', (reaction, position, count, expected) => {
    expect(scoreCup(reaction, position, count)).toBe(expected);
  });
});
