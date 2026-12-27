import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { nearMe, WhereService } from './where.service';

/** The area as a word in a sentence. Tapping it opens the list of areas. */
@Component({
  selector: 'app-area-pick',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pick' },
  template: `{{ service.positionState() === 'finding' ? t().find.finding : service.name() }}<select #field [attr.aria-label]="t().find.area" (change)="choose(field)">
      <option [value]="nearMe" [selected]="service.choice() === nearMe">{{ t().find.nearMe }}</option>
      <option value="" [selected]="!service.choice()">{{ t().find.anywhere }}</option>
      @if (service.areas.hasValue()) {
        @for (area of service.areas.value(); track area.slug) {
          <option [value]="area.slug" [selected]="area.slug === service.choice()">{{ area.name }}</option>
        }
      }
    </select>`,
})
export class AreaPick {
  protected readonly service = inject(WhereService);
  protected readonly t = inject(I18nService).t;
  protected readonly nearMe = nearMe;

  /** The list keeps showing what counts, as the position may not be available. */
  protected choose(field: HTMLSelectElement): void {
    const choice = field.value;
    field.value = this.service.choice();
    this.service.choose(choice);
  }
}
