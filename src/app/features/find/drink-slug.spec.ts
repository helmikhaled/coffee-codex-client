import { drinkSlug } from './glass-look';

describe('drinkSlug', () => {
  it.each([
    ['Nescafé Tarik', 'nescafe-tarik'],
    ['Kopi O', 'kopi-o'],
    ['Dirty Latte', 'dirty-latte'],
    ['Something Else', null],
    ['constructor', null],
    ['', null],
  ])('should know that %s is %s', (name, slug) => expect(drinkSlug(name)).toBe(slug));
});
