import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { I18nService } from '../../core/i18n/i18n.service';
import { describePage, shorten } from '../../core/page/describe-page';
import { privacy } from './privacy';

/** What we keep about people, in plain words. */
@Component({
  selector: 'app-privacy-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let text = words();
    <article class="max-w-2xl pb-16 pt-2 sm:pt-4">
      <h1 class="question">{{ text.title }}</h1>
      <p class="mt-5 text-xl leading-snug">{{ text.intro }}</p>
      @for (section of text.sections; track $index) {
        <section class="mt-10 border-t border-line pt-6">
          <h2 class="section-title">{{ section.title }}</h2>
          @for (line of section.lines; track $index) {
            <p class="mt-3">{{ line }}</p>
          }
        </section>
      }
      <section class="mt-10 border-t border-line pt-6">
        <h2 class="section-title">{{ text.rightsTitle }}</h2>
        <p class="mt-3">{{ text.rights }}</p>
        <a [routerLink]="i18n.link('/settings')" class="text-link">{{ i18n.t().settings.title }}</a>
        @if (email) {
          <p class="mt-3">
            {{ text.contact }}
            <a class="font-semibold underline underline-offset-4" [href]="'mailto:' + email">{{
              email
            }}</a>
          </p>
        }
        <p class="mt-6 text-soft">{{ text.updated }}</p>
      </section>
    </article>
  `,
})
export class PrivacyPage {
  protected readonly i18n = inject(I18nService);
  protected readonly words = computed(() => privacy[this.i18n.locale()]);
  protected readonly email = environment.contactEmail;

  constructor() {
    describePage(() => ({
      path: '/privacy',
      title: this.words().title,
      description: shorten(this.words().intro),
    }));
  }
}
