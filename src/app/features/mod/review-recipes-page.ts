import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { RecipeForReviewDto } from '../../contracts/member-recipes.dto';
import { paged, Pager } from '../../layout/pager/pager';
import { MemberPhoto } from '../photos/member-photo';
import { MemberRecipesApiService } from '../brew/member-recipes-api.service';

@Component({
  selector: 'app-review-recipes-page',
  imports: [RouterLink, MemberPhoto, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="max-w-2xl">
      <h2 class="section-title">Review recipes</h2>
      <p class="mt-2 text-soft">
        Check that each recipe is complete, safe to make and not copied without credit, and that the
        photos show the coffee.
      </p>
      <p role="status" class="mt-3 min-h-6 font-semibold">{{ message() }}</p>

      @if (queue.error()) {
        <p role="alert" class="problem">The recipes could not be loaded.</p>
        <button type="button" class="btn-outline mt-3" (click)="queue.reload()">Try again</button>
      } @else if (queue.hasValue()) {
        <ul class="mt-3 grid gap-6">
          @for (item of list.items(); track item.recipe.id) {
            <li class="rounded-2xl border border-line p-4 [overflow-wrap:anywhere] sm:p-6">
              <p class="text-sm font-semibold text-ink">
                {{
                  item.status === 'Live'
                    ? 'Changed by its author, already live'
                    : 'New, not visible yet'
                }}
              </p>
              <h3 class="mt-1 text-2xl font-medium">{{ item.recipe.title }}</h3>
              <p class="text-sm text-soft">
                By {{ item.recipe.author.name }} · {{ item.recipe.category }} ·
                {{ item.recipe.brewSpecs.difficulty }} ·
                {{ item.recipe.brewSpecs.timeInMinutes }} min
              </p>
              @if (item.recipe.remixOf; as original) {
                <p class="text-sm">
                  Remix of
                  <a class="underline" [routerLink]="['/r', original.id]">{{ original.title }}</a>
                </p>
              }
              @if (item.recipe.tastesLike) {
                <p class="text-sm">Tastes like {{ item.recipe.tastesLike }}</p>
              }
              @if (item.recipe.images.length) {
                <div class="mt-3 flex flex-wrap gap-3">
                  @for (image of item.recipe.images; track image.id) {
                    <app-member-photo
                      class="h-40 w-40"
                      [url]="image.url"
                      [alt]="'Photo ' + ($index + 1) + ' of ' + item.recipe.title"
                    />
                  }
                </div>
              }
              <p class="mt-3">{{ item.recipe.description }}</p>
              <h4 class="mt-4 font-semibold">Ingredients</h4>
              <ul class="ml-5 list-disc">
                @for (ingredient of item.recipe.ingredients; track $index) {
                  <li>
                    {{ ingredient.quantityValue }} {{ ingredient.unit }} {{ ingredient.name }}
                  </li>
                }
              </ul>
              <h4 class="mt-4 font-semibold">Steps</h4>
              <ol class="ml-5 list-decimal">
                @for (step of item.recipe.steps; track $index) {
                  <li>{{ step.instruction }}</li>
                }
              </ol>

              @if (rejectingId() === item.recipe.id) {
                <label class="field-label mt-5 block">
                  What should the author fix?
                  <textarea
                    #box
                    rows="2"
                    maxlength="300"
                    class="field h-auto py-2"
                    (input)="reason.set(box.value.trim())"
                  ></textarea>
                </label>
                <div class="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    class="btn-primary"
                    [disabled]="isSaving() || !reason()"
                    (click)="decide(item, reason())"
                  >
                    {{
                      item.status === 'Live'
                        ? 'Take down and send reason'
                        : 'Reject and send reason'
                    }}
                  </button>
                  <button type="button" class="btn-outline" (click)="rejectingId.set(null)">
                    Cancel
                  </button>
                </div>
              } @else {
                <div class="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    class="btn-primary"
                    [disabled]="isSaving()"
                    (click)="decide(item, null)"
                  >
                    {{ item.status === 'Live' ? 'Looks good' : 'Approve' }}
                  </button>
                  <button
                    type="button"
                    class="btn-outline"
                    [disabled]="isSaving()"
                    (click)="reason.set(''); rejectingId.set(item.recipe.id)"
                  >
                    {{ item.status === 'Live' ? 'Take down' : 'Reject' }}
                  </button>
                  <a [routerLink]="['/brew', item.recipe.id, 'edit']" class="btn-outline">Edit</a>
                </div>
              }
            </li>
          } @empty {
            <li class="text-lg">Nothing to review. All caught up.</li>
          }
        </ul>
        <app-pager class="mt-6" [page]="list.page()" [size]="list.size" [total]="list.total()" />
      } @else {
        <p>Loading…</p>
      }
    </div>
  `,
})
export class ReviewRecipesPage {
  private readonly api = inject(MemberRecipesApiService);

  protected readonly queue = rxResource({ stream: () => this.api.getQueue() });
  /** A recipe is long, so only a few at once. */
  protected readonly list = paged(
    computed(() => (this.queue.hasValue() ? this.queue.value() : [])),
    5,
  );
  protected readonly rejectingId = signal<string | null>(null);
  protected readonly reason = signal('');
  protected readonly isSaving = signal(false);
  protected readonly message = signal('');

  /** @param reason Null approves the recipe. */
  protected async decide(
    { recipe, updatedAt }: RecipeForReviewDto,
    reason: string | null,
  ): Promise<void> {
    this.isSaving.set(true);
    this.message.set('');
    try {
      await firstValueFrom(
        this.api.review(recipe.id, { approve: reason === null, reason, updatedAt }),
      );
      this.message.set(`${recipe.title} was ${reason === null ? 'approved' : 'sent back'}.`);
      this.queue.update((items) => items?.filter((item) => item.recipe.id !== recipe.id));
      this.rejectingId.set(null);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        this.message.set(`${recipe.title} has just changed. Please look at it again.`);
        this.rejectingId.set(null);
        this.queue.reload();
      } else {
        this.message.set('Your decision was not saved. Please try again.');
      }
    } finally {
      this.isSaving.set(false);
    }
  }
}
