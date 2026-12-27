import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { AuthorDto } from '../../contracts/recipe-detail.dto';
import { RecipeCategory } from '../../contracts/recipe-summary.dto';

@Component({
  selector: 'app-recipe-metadata',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
  template: `
    <section class="grid gap-x-10 gap-y-5 sm:grid-cols-3" aria-labelledby="recipe-metadata-heading">
      <div class="sm:col-span-3">
        <h2 id="recipe-metadata-heading" class="section-title">
          {{ t().recipe.notes }}
        </h2>
      </div>

      <div class="border-t border-line pt-3">
        <p class="text-soft">{{ t().recipe.categoryLabel }}</p>
        <p class="mt-1 text-base font-semibold text-ink">{{ t().recipe.category[category()] }}</p>
      </div>

      <div class="border-t border-line pt-3">
        <p class="text-soft">{{ t().recipe.tags }}</p>
        @if (tags().length > 0) {
          <p class="mt-1 font-semibold">{{ tags().join(', ') }}</p>
        } @else {
          <p class="mt-2 text-soft">{{ t().recipe.noTags }}</p>
        }
      </div>

      <div class="border-t border-line pt-3">
        <p class="text-soft">{{ t().recipe.author }}</p>
        <div class="mt-2 flex items-center gap-3">
          @if (canRenderAuthorAvatar()) {
            <img
              [src]="author().avatarUrl"
              [alt]="author().name + ' avatar'"
              class="h-11 w-11 rounded-full object-cover"
              loading="lazy"
              decoding="async"
              (error)="markAuthorAvatarError(author().avatarUrl)"
            />
          } @else {
            <span
              class="inline-flex h-11 w-11 items-center justify-center rounded-full bg-ink/10 text-sm font-semibold text-ink"
              aria-hidden="true"
            >
              {{ authorInitial() }}
            </span>
          }
          <p class="text-base font-semibold text-ink">{{ author().name }}</p>
        </div>
      </div>
    </section>
  `,
})
export class RecipeMetadata {
  protected readonly t = inject(I18nService).t;

  author = input<AuthorDto>({ id: 'author', name: 'Coffee Codex', avatarUrl: '' });
  category = input<RecipeCategory>('Modern');
  tags = input<string[]>([]);

  private readonly avatarErrors = signal<Record<string, boolean>>({});

  markAuthorAvatarError(url: string): void {
    if (!url) {
      return;
    }

    this.avatarErrors.update((current) => ({ ...current, [url]: true }));
  }

  canRenderAuthorAvatar(): boolean {
    const avatarUrl = this.author().avatarUrl;
    if (!avatarUrl) {
      return false;
    }

    return !this.avatarErrors()[avatarUrl];
  }

  authorInitial(): string {
    const firstChar = this.author().name?.trim().charAt(0);
    return firstChar ? firstChar.toUpperCase() : 'C';
  }
}
