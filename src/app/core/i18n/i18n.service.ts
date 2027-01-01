import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  computed,
  effect,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { AddOn } from '../../contracts/cups.dto';
import { en, Messages } from './messages.en';

export type Locale = 'en' | 'ms';

const properNames = new Set([
  'AeroPress',
  'C',
  'Earl',
  'Grey',
  'Hainan',
  'Ipoh',
  'Milo',
  'Nescafé',
  'O',
  'Spanish',
  'Vietnamese',
]);
const malayPrefix = /^\/ms(?=\/|\?|#|$)/;

/** The language comes from the address: Malay pages sit under /ms, English ones at the root. */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly isInBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    // Before the first page is ready the router only knows "/", so read the browser's address.
    {
      initialValue: this.router.navigated
        ? this.router.url
        : (this.document.location?.pathname ?? '/'),
    },
  );

  readonly locale = computed<Locale>(() => (malayPrefix.test(this.url()) ? 'ms' : 'en'));
  private readonly malay = signal<Messages | null>(null);
  /** English while the Malay texts are on their way. */
  readonly t = computed(() => (this.locale() === 'ms' && this.malay()) || en);

  constructor() {
    effect(() => (this.document.documentElement.lang = this.locale()));
    effect(() => void this.loadTexts().catch(() => undefined));
  }

  /** Most people read English, so the Malay texts are a download of their own. */
  async loadTexts(locale = this.locale()): Promise<void> {
    if (locale === 'ms' && !untracked(this.malay)) {
      this.malay.set((await import('./messages.ms')).ms);
    }
  }

  /** A score out of 10, always with one decimal. */
  score(value: number): string {
    return value.toFixed(1);
  }

  /** RM 12 or RM 3.50, kept on one line. */
  price(value: number): string {
    return `RM\u00a0${this.amount(value)}`;
  }

  /** RM 12–14, or RM 12 when both are the same. The word joiners (U+2060) keep it on one line. */
  priceRange(low: number, high: number): string {
    return low === high ? this.price(low) : `${this.price(low)}\u2060–\u2060${this.amount(high)}`;
  }

  private amount(value: number): string {
    return Number.isInteger(value) ? String(value) : value.toFixed(2);
  }

  /** Such as "5 minutes ago". A page that is made during the build stays a day, so it gets the date. */
  ago(date: string): string {
    if (!this.isInBrowser) {
      return new Intl.DateTimeFormat(this.locale(), { dateStyle: 'long' }).format(new Date(date));
    }

    const minutes = Math.max(0, Math.round((Date.now() - Date.parse(date)) / 60000));
    const [value, unit] =
      minutes < 60
        ? [minutes, 'minute' as const]
        : minutes < 1440
          ? [Math.round(minutes / 60), 'hour' as const]
          : [Math.round(minutes / 1440), 'day' as const];
    return new Intl.RelativeTimeFormat(this.locale(), { numeric: 'auto' }).format(-value, unit);
  }

  /** Such as "1 Jan 2027, 6:22 pm". */
  dateTime(date: string): string {
    return new Intl.DateTimeFormat(this.locale() === 'en' ? 'en-MY' : 'ms', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(date));
  }

  /** Such as "December 2026". */
  month(date: string): string {
    return new Intl.DateTimeFormat(this.locale(), { month: 'long', year: 'numeric' }).format(
      new Date(date),
    );
  }

  /** A drink inside a sentence: "Flat White" is "flat white", and "Spanish Latte" is "Spanish latte". */
  drinkName(name: string): string {
    return name.replace(/\S+/g, (word) =>
      properNames.has(word) ? word : word.toLocaleLowerCase(),
    );
  }

  /** How a drink was ordered, such as "iced, oat milk". */
  addOns(addOns: readonly AddOn[]): string {
    return addOns.map((addOn) => this.t().addOn[addOn]).join(', ');
  }

  /** Where a cup was had: a place and its area, or home. */
  where(cup: { place: string | null; area: string | null }): string {
    return cup.place ? `${cup.place} · ${cup.area}` : this.t().log.homeBrew;
  }

  /** The address of a page in the current language. */
  link(path: string): string {
    return this.locale() === 'en' ? path : path === '/' ? '/ms' : `/ms${path}`;
  }

  /** The current page's address in another language, keeping its search and filters. */
  currentPageIn(locale: Locale): string {
    const english = this.url().replace(malayPrefix, '') || '/';
    const path = english.startsWith('/') ? english : `/${english}`;
    if (locale === 'en') {
      return path;
    }

    // The admin and moderator pages are only in English.
    return /^\/(admin|mod)\b/.test(path) ? '/ms' : `/ms${path.replace(/^\/(?=\?|#|$)/, '')}`;
  }
}
