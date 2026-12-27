import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { DrinkStore } from './drink.store';

/** The drink as a word in a sentence. Tapping it opens the list of drinks. */
@Component({
  selector: 'app-drink-pick',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pick' },
  template: `{{ label()
    }}<select #field [attr.aria-label]="t().find.drink" (change)="chosen.emit(field.value)">
      @for (group of store.groups(); track group.name) {
        <optgroup [label]="t().find[group.name]">
          @for (drink of group.drinks; track drink.slug) {
            <option [value]="drink.slug" [selected]="drink.slug === slug()">
              {{ drink.name }}
            </option>
          }
        </optgroup>
      }
    </select>`,
})
export class DrinkPick {
  protected readonly t = inject(I18nService).t;
  protected readonly store = inject(DrinkStore);

  readonly slug = input.required<string>();
  /** The name as it is written in the sentence. */
  readonly label = input.required<string>();
  readonly chosen = output<string>();
}
