import { GlassName } from './glass-look';

/** How a drink looks when no recipe says how much goes in. */
export interface DrinkStyle {
  glass: GlassName;
  /** The colour of the page. */
  tint: string;
  /** Layered: the top is poured over the base. Blended: something is poured into the start. Brewed: one liquid. */
  kind: 'layered' | 'blended' | 'brewed';
  base: string;
  /** The upper layer, or else the foam. */
  top: string;
  /** Where layers meet. */
  mix?: string;
  /** What a blended drink starts with, and what goes into it. */
  start?: string;
  added?: string;
  /** The part of the drink that is foam. */
  foam?: number;
  /** Syrup or condensed milk at the bottom, and its colour where it meets the drink. */
  sunk?: readonly [colour: string, mix: string];
  ice?: number;
  isFizzy?: boolean;
  topping?: Topping;
  /** The colour of a citrus slice. */
  slice?: string;
}

export type Topping = 'scoop' | 'cream' | 'pearls' | 'powder';

const espresso = '#3c1b0f';
export const milk = '#f6eee7';

/** Not in the list of drinks to look for, to keep it short. People can still search for them and log them. */
export const unlistedDrinks: readonly string[] = [
  'kopi',
  'kopi-o',
  'kopi-c',
  'kopi-c-special',
  'kopi-gu-you',
  'hainan-coffee',
  'cham',
  'nescafe-tarik',
  'teh-o',
  'teh-c',
  'teh-c-special',
  'teh-o-limau',
  'milk-tea',
  'fruit-tea',
  'milo',
];

export const drinkStyles: Record<string, DrinkStyle> = {
  // Black
  'espresso': { glass: 'espressoCup', tint: '#e4ddd6', kind: 'brewed', base: '#2b130a', top: '#b5783f', foam: 0.18 },
  'americano': { glass: 'cup', tint: '#dfdcd8', kind: 'brewed', base: '#2e150b', top: '#8a5428', foam: 0.03 },
  'orange-americano': { glass: 'tall', tint: '#f3d8cd', kind: 'layered', base: '#ffa21f', top: '#3b170b', mix: '#c84f10', ice: 2, slice: '#ff9d2e' },
  'coconut-americano': { glass: 'tall', tint: '#d9e4dc', kind: 'layered', base: '#eee9da', top: espresso, mix: '#a9764a', ice: 2 },
  'espresso-tonic': { glass: 'tall', tint: '#cfe3dd', kind: 'layered', base: '#f3f8f6', top: '#4a200d', mix: '#c07a3c', ice: 3, isFizzy: true },
  'shakerato': { glass: 'coupe', tint: '#e8dccb', kind: 'brewed', base: '#6e3c1f', top: '#d6ad7c', foam: 0.3 },
  'pour-over': { glass: 'cup', tint: '#e8dcd0', kind: 'brewed', base: '#4e2211', top: '#7f4824', foam: 0.02 },
  'aeropress': { glass: 'cup', tint: '#dcdfdb', kind: 'brewed', base: '#3a190d', top: '#99643a', foam: 0.06 },
  'batch-brew': { glass: 'cup', tint: '#e9e1cf', kind: 'brewed', base: '#36180c', top: '#6b3a1d', foam: 0.02 },
  'cold-brew': { glass: 'tall', tint: '#d6dde0', kind: 'brewed', base: '#251009', top: '#b98c62', foam: 0.1, ice: 3 },

  // Coffee with milk
  'espresso-macchiato': { glass: 'espressoCup', tint: '#e6dace', kind: 'brewed', base: '#3a1a0d', top: '#f3e4cf', foam: 0.24 },
  'cortado': { glass: 'cortado', tint: '#d3dfd5', kind: 'blended', base: '#a9683a', top: '#ecd2ad', foam: 0.07 },
  'piccolo': { glass: 'piccolo', tint: '#dee2cd', kind: 'blended', base: '#b87a48', top: '#f5e6cf', foam: 0.17 },
  'magic': { glass: 'flatCup', tint: '#dfd8e8', kind: 'blended', base: '#9c5f35', top: '#f1dec4', foam: 0.07 },
  'flat-white': { glass: 'flatCup', tint: '#d5e0df', kind: 'blended', base: '#b57a49', top: '#f4e6d2', foam: 0.09 },
  'latte': { glass: 'cup', tint: '#d9dfe6', kind: 'blended', base: '#cb9a6c', top: '#f7ecdd', foam: 0.17 },
  'cappuccino': { glass: 'wideCup', tint: '#e5ddd9', kind: 'blended', base: '#b9804f', top: '#fbf3e8', foam: 0.38, topping: 'powder' },
  'mocha': { glass: 'cup', tint: '#e6d5cf', kind: 'blended', base: '#7c4a30', top: '#f3e3d3', foam: 0.14, sunk: ['#33150c', '#54291a'], topping: 'powder' },
  'dirty-latte': { glass: 'tumbler', tint: '#d5e0e7', kind: 'layered', base: milk, top: espresso, mix: '#b26a34', ice: 2 },
  'spanish-latte': { glass: 'tumbler', tint: '#f0dfc0', kind: 'layered', base: '#f5e8d8', top: '#4a2110', mix: '#b5774a', sunk: ['#ecd091', '#f0dcb0'], ice: 2 },
  'caramel-macchiato': { glass: 'tumbler', tint: '#f0d9b8', kind: 'layered', base: '#f6eadb', top: '#5a2c14', mix: '#b97a41', sunk: ['#bd6f1d', '#dfa95f'], ice: 2 },
  'affogato': { glass: 'small', tint: '#efe0c6', kind: 'layered', base: '#f8ebcf', top: espresso, mix: '#b97a41', topping: 'scoop' },
  'vietnamese-coffee': { glass: 'tumbler', tint: '#eadfc9', kind: 'layered', base: '#f3dfb6', top: '#2c120a', mix: '#a66a35', ice: 2 },
  'coffee-frappe': { glass: 'tall', tint: '#e8ddd0', kind: 'brewed', base: '#bd9670', top: '#d9bd9d', foam: 0.08, topping: 'cream' },

  // Kopitiam
  'kopi': { glass: 'kopitiamCup', tint: '#ecdccb', kind: 'brewed', base: '#5f3219', top: '#b98553', foam: 0.08, sunk: ['#f1dcb0', '#a8733f'] },
  'kopi-o': { glass: 'kopitiamCup', tint: '#ddd8d0', kind: 'brewed', base: '#1f0d07', top: '#5f3418', foam: 0.03 },
  'kopi-c': { glass: 'kopitiamCup', tint: '#e7dcc8', kind: 'blended', start: '#2a120a', base: '#8d5630', top: '#cfa171', foam: 0.08 },
  'kopi-c-special': { glass: 'tall', tint: '#ecd9c0', kind: 'layered', base: '#f3e4cb', top: '#4a2210', mix: '#a06a3a', sunk: ['#3d1c0b', '#9a6a3d'], ice: 2 },
  'white-coffee': { glass: 'kopitiamCup', tint: '#eee3cf', kind: 'blended', start: '#8a5a35', base: '#c99b6b', top: '#f3e2c6', foam: 0.22 },
  'hainan-coffee': { glass: 'kopitiamCup', tint: '#e6d6c4', kind: 'blended', start: '#3a1b0e', base: '#94582f', top: '#d9b184', foam: 0.14 },
  'cham': { glass: 'kopitiamCup', tint: '#ead8c6', kind: 'blended', start: '#c07a3e', added: '#3a1b0e', base: '#99552b', top: '#d3a273', foam: 0.1 },
  'kopi-gu-you': { glass: 'kopitiamCup', tint: '#f2e3b8', kind: 'brewed', base: '#2a130a', top: '#e8b84e', foam: 0.08 },
  'nescafe-tarik': { glass: 'tumbler', tint: '#e9d5c0', kind: 'brewed', base: '#a26a40', top: '#ecd3ae', foam: 0.24 },

  // Tea
  'teh-tarik': { glass: 'tumbler', tint: '#f3dcc0', kind: 'brewed', base: '#c77f45', top: '#f2d7af', foam: 0.24 },
  'teh-o': { glass: 'kopitiamCup', tint: '#f1dfcb', kind: 'brewed', base: '#a94d17', top: '#c26a2b', foam: 0.02 },
  'teh-c': { glass: 'kopitiamCup', tint: '#efe0ca', kind: 'blended', start: '#a94d17', base: '#d19a63', top: '#ecd0a6', foam: 0.08 },
  'teh-c-special': { glass: 'tall', tint: '#f2dcbd', kind: 'layered', base: '#f7e9d2', top: '#b5622a', mix: '#dba56f', sunk: ['#4a220d', '#a87443'], ice: 2 },
  'teh-o-limau': { glass: 'tall', tint: '#e9e7c4', kind: 'brewed', base: '#c9641d', top: '#dd8a3c', foam: 0.02, ice: 3, slice: '#a9c83f' },
  'chai-latte': { glass: 'cup', tint: '#f0dcc4', kind: 'blended', start: '#9a4f22', base: '#d0a272', top: '#f6e7cf', foam: 0.2, topping: 'powder' },
  'milk-tea': { glass: 'tall', tint: '#ecdccf', kind: 'blended', start: '#a5592a', base: '#cf9f75', top: '#e3bf98', foam: 0.03, ice: 2, topping: 'pearls' },
  'fruit-tea': { glass: 'tall', tint: '#f7d9c2', kind: 'layered', base: '#f6b13f', top: '#c9432c', mix: '#e8763a', ice: 3, slice: '#ffb02e' },

  // Matcha and others
  'matcha-latte': { glass: 'tumbler', tint: '#dbe4ca', kind: 'layered', base: milk, top: '#7d9b45', mix: '#b9c98f', ice: 2 },
  'dirty-matcha': { glass: 'tumbler', tint: '#d3dcbc', kind: 'layered', base: '#c3d197', top: espresso, mix: '#7d6a33', ice: 2 },
  'strawberry-matcha': { glass: 'tall', tint: '#f2d7d8', kind: 'layered', base: '#f8e9e4', top: '#7d9b45', mix: '#c3cc9c', sunk: ['#e4606e', '#f2a9ae'], ice: 2 },
  'coconut-matcha': { glass: 'tall', tint: '#dbe4d6', kind: 'layered', base: '#eee9da', top: '#6f9140', mix: '#b9c98f', ice: 2 },
  'hojicha-latte': { glass: 'tumbler', tint: '#e9dccd', kind: 'layered', base: milk, top: '#8b5633', mix: '#c69f78', ice: 2 },
  'chocolate': { glass: 'cup', tint: '#e4d4ce', kind: 'brewed', base: '#54291a', top: '#a8714e', foam: 0.12 },
  'milo': { glass: 'tall', tint: '#dbe3cf', kind: 'brewed', base: '#7b4a2c', top: '#b98a62', foam: 0.07, ice: 3, topping: 'powder' },
};
