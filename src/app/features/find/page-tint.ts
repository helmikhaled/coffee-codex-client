import { DOCUMENT } from '@angular/common';
import { DestroyRef, effect, inject } from '@angular/core';
import { drinkTint } from './glass-look';

/** Gives the page the colour of a drink, or a colour of its own, until the page closes. */
export function tintPage(tint: () => string | null | undefined): void {
  const root = inject(DOCUMENT).documentElement;
  effect(() => {
    const value = tint();
    if (value) {
      root.style.setProperty('--tint', value.startsWith('#') ? value : drinkTint(value));
    } else {
      root.style.removeProperty('--tint');
    }
  });
  inject(DestroyRef).onDestroy(() => root.style.removeProperty('--tint'));
}
