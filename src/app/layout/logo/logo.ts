import { ChangeDetectionStrategy, Component } from '@angular/core';

/** A thin circle, half full of coffee. The files in "public" have the same shapes. */
@Component({
  selector: 'app-logo-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block shrink-0' },
  template: `
    <svg viewBox="0 0 64 64" class="block h-full w-full" aria-hidden="true">
      <path class="fill-[#b8692f] dark:fill-[#d08546]" d="M12 33H52A20 20 0 0 1 12 33Z" />
      <circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" stroke-width="4" />
    </svg>
  `,
})
export class LogoMark {}

/** The symbol next to the name. */
@Component({
  selector: 'app-logo',
  imports: [LogoMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'inline-flex items-center gap-[0.4em] whitespace-nowrap font-medium tracking-[-0.04em]',
  },
  template: `<app-logo-mark class="h-[1.3em] w-[1.3em]" />Coffee Codex`,
})
export class Logo {}
