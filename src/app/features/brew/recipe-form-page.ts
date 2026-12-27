import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, signal, untracked, viewChild } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, firstValueFrom, map, Observable } from 'rxjs';
import { RecipeDraftDto, RecipeForReviewDto, RecipeStatus } from '../../contracts/member-recipes.dto';
import { ImageDto, RecipeDetailDto } from '../../contracts/recipe-detail.dto';
import { DifficultyLevel, RecipeCategory } from '../../contracts/recipe-summary.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserFacade } from '../../core/user/user.facade';
import { CupsApiService } from '../cups/cups-api.service';
import { MemberPhoto } from '../photos/member-photo';
import { PhotoPicker } from '../photos/photo-picker';
import { PhotoProblem, photoProblem } from '../photos/photo-problem';
import { PhotosService } from '../photos/photos.service';
import { RecipeBrewSpecs } from '../recipe/recipe-brew-specs';
import { RecipeDetailApiService } from '../recipe/recipe-detail-api.service';
import { RecipeIngredients } from '../recipe/recipe-ingredients';
import { RecipePreparationSteps } from '../recipe/recipe-preparation-steps';
import { MemberRecipesApiService } from './member-recipes-api.service';

const draftKey = 'coffee-codex-recipe-draft';
const maxLines = 30;
const maxPhotos = 3;

/** Some phone keyboards only offer a comma. */
const toNumber = (text: string) => (text.trim() ? Number(text.trim().replace(',', '.')) : null);
const amount = (min: number, max: number, isWhole = false) => (control: AbstractControl<string>) => {
  const text = control.value.trim();
  const value = toNumber(text);
  const isNumber = (isWhole ? /^\d+$/ : /^\d+([.,]\d{1,2})?$/).test(text);
  return value === null || (isNumber && value >= min && value <= max) ? null : { amount: true };
};
const filled = (control: AbstractControl<string>) => (control.value.trim() ? null : { required: true });

/** Shares a new recipe, a remix of another, or changes one that is already here. */
@Component({
  selector: 'app-recipe-form-page',
  imports: [ReactiveFormsModule, RouterLink, RecipeBrewSpecs, RecipeIngredients, RecipePreparationSteps, MemberPhoto, PhotoPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recipe-form-page.html',
})
export class RecipeFormPage {
  private readonly api = inject(MemberRecipesApiService);
  private readonly cupsApi = inject(CupsApiService);
  private readonly photosApi = inject(PhotosService);
  private readonly recipeApi = inject(RecipeDetailApiService);
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage;
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly user = inject(UserFacade);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  protected readonly categories: readonly RecipeCategory[] = ['Classic', 'Modern', 'Citrus', 'Dessert', 'Iced'];
  protected readonly difficulties: readonly DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
  protected readonly maxLines = maxLines;

  private readonly drinkList = rxResource({ stream: () => this.cupsApi.getDrinks() });
  protected readonly drinks = computed(() => (this.drinkList.hasValue() ? this.drinkList.value() : []));

  /** The recipe to change. */
  readonly id = input<string>();
  /** The recipe to start from. */
  readonly remix = input<string>();

  protected readonly source = rxResource({
    params: () => (this.id() || this.remix() ? { id: this.id(), remix: this.remix() } : undefined),
    stream: ({ params }): Observable<Pick<RecipeForReviewDto, 'recipe' | 'rejectionReason'> & { status: RecipeStatus | null }> =>
      params.id
        ? this.api.getForEdit(params.id)
        : this.recipeApi.getRecipeById(params.remix!).pipe(map((recipe) => ({ recipe, status: null, rejectionReason: null }))),
  });

  /** A moderator is changing the recipe of someone else. */
  protected readonly isReview = computed(
    () =>
      !!this.id() &&
      this.source.hasValue() &&
      this.source.value()?.recipe.ownerProfileId !== this.user.profile()?.id,
  );

  protected readonly form = this.fb.group({
    basics: this.fb.group({
      title: ['', [filled, Validators.maxLength(100)]],
      description: ['', [filled, Validators.maxLength(2000)]],
      category: ['' as RecipeCategory | '', Validators.required],
      difficulty: ['Beginner' as DifficultyLevel],
      timeInMinutes: ['', [filled, amount(1, 2880, true)]],
      /** The main drink, and up to two more. */
      drinks: this.fb.array(['', '', '']),
      tastesLike: ['', Validators.maxLength(100)],
    }),
    brew: this.fb.group({
      coffeeDoseInGrams: ['', amount(0, 1000)],
      coffeeYieldInGrams: ['', amount(0, 5000)],
      milkInMl: ['', amount(0, 5000, true)],
      cupSizeInMl: ['', amount(0, 5000, true)],
      ingredients: this.fb.array([this.ingredientRow()]),
      steps: this.fb.array([this.stepRow()]),
    }),
  });
  protected readonly basics = this.form.controls.basics.controls;
  protected readonly brew = this.form.controls.brew.controls;
  protected readonly amounts = [
    { control: this.brew.coffeeDoseInGrams, label: 'dose', unit: 'g' },
    { control: this.brew.coffeeYieldInGrams, label: 'yield', unit: 'g' },
    { control: this.brew.milkInMl, label: 'milk', unit: 'ml' },
    { control: this.brew.cupSizeInMl, label: 'cupSize', unit: 'ml' },
  ] as const;

  /** The first is the cover. */
  protected readonly photos = signal<Pick<ImageDto, 'id' | 'url'>[]>([]);
  protected readonly canAddPhoto = computed(() => this.photos().length < maxPhotos);
  protected readonly isUploading = signal(false);
  protected readonly photoProblem = signal<PhotoProblem | null>(null);

  protected readonly step = signal<'basics' | 'brew' | 'review'>('basics');
  protected readonly stepNumber = computed(() => ['basics', 'brew', 'review'].indexOf(this.step()) + 1);
  /** What will be sent, shown for a last look. */
  protected readonly draft = signal<RecipeDraftDto | null>(null);
  protected readonly preview = computed(() => ({
    steps: this.draft()?.steps.map((instruction, index) => ({ order: index + 1, instruction })) ?? [],
    specs: { ...this.draft()!, milkInMl: this.draft()?.milkInMl ?? 0, cupSizeInMl: this.draft()?.cupSizeInMl ?? 0 },
  }));

  protected readonly isSaving = signal(false);
  protected readonly problem = signal<'incomplete' | 'limit' | 'failed' | null>(null);
  protected readonly done = signal<'sent' | 'saved' | null>(null);

  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  constructor() {
    effect(() => {
      const source = this.source.hasValue() ? this.source.value() : undefined;
      if (source) {
        untracked(() => this.fill(source.recipe));
      }
    });
    // Not on the first page load: only when the step changes or the form is replaced.
    let isFirst = true;
    effect(() => {
      this.step();
      this.done();
      if (!isFirst) {
        this.heading()?.nativeElement.focus();
      }
      isFirst = false;
    });

    // Phones often close a page in the background, so an unfinished new recipe is kept.
    queueMicrotask(() => this.restoreDraft());
    this.form.valueChanges.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => {
      this.keepDraft();
    });
  }

  protected isWrong(control: AbstractControl): boolean {
    return control.touched && control.invalid;
  }

  protected addIngredient(): void {
    this.brew.ingredients.push(this.ingredientRow());
  }

  protected addStep(): void {
    this.brew.steps.push(this.stepRow());
  }

  protected async addPhoto(file: File): Promise<void> {
    this.isUploading.set(true);
    this.photoProblem.set(null);
    try {
      const id = await this.photosApi.upload(file);
      this.photos.update((photos) => [...photos, { id, url: `/photos/${id}` }]);
      this.keepDraft();
    } catch (error) {
      this.photoProblem.set(photoProblem(error));
    } finally {
      this.isUploading.set(false);
    }
  }

  protected removePhoto(id: string): void {
    this.photos.update((photos) => photos.filter((photo) => photo.id !== id));
    this.keepDraft();
  }

  protected goTo(step: 'basics' | 'brew' | 'review'): void {
    const isForward = step === 'review' || (step === 'brew' && this.step() === 'basics');
    const current = this.step() === 'basics' ? this.form.controls.basics : this.form.controls.brew;
    if (isForward && current.invalid) {
      current.markAllAsTouched();
      this.problem.set('incomplete');
      return;
    }

    this.problem.set(null);
    if (step === 'review') {
      this.draft.set(this.toDraft());
    }
    this.step.set(step);
  }

  protected async save(): Promise<void> {
    const reviewed = this.draft();
    if (!reviewed || this.isSaving() || this.isUploading()) {
      return;
    }

    const draft = { ...reviewed, photos: this.photos().map((photo) => photo.id) };

    this.isSaving.set(true);
    this.problem.set(null);
    try {
      const id = this.id();
      if (id) {
        await firstValueFrom(this.api.edit(id, draft));
      } else {
        await firstValueFrom(this.api.create(draft));
      }

      const source = this.source.hasValue() ? this.source.value() : undefined;
      this.done.set(!this.isReview() && source?.status !== 'Live' ? 'sent' : 'saved');
      if (this.isNew()) {
        this.keep(null);
      }
    } catch (error) {
      const status = error instanceof HttpErrorResponse ? error.status : 0;
      this.problem.set(status === 429 ? 'limit' : 'failed');
    } finally {
      this.isSaving.set(false);
    }
  }

  private isNew(): boolean {
    return !this.id() && !this.remix();
  }

  private ingredientRow(name = '', quantityValue = '', unit = '') {
    return this.fb.group({
      name: [name, [filled, Validators.maxLength(100)]],
      quantityValue: [quantityValue, [filled, amount(0.01, 10000)]],
      unit: [unit, Validators.maxLength(20)],
    });
  }

  private stepRow(text = '') {
    return this.fb.control(text, [filled, Validators.maxLength(1000)]);
  }

  private fill(recipe: RecipeDetailDto): void {
    const specs = recipe.brewSpecs;
    // A remix is someone's own recipe, so it needs their own photos.
    this.photos.set(this.id() ? recipe.images : []);
    const text = (value: number | null | undefined) => (value ? String(value) : '');
    this.form.controls.basics.patchValue({
      title: recipe.title,
      description: recipe.description,
      category: recipe.category,
      difficulty: specs?.difficulty ?? 'Beginner',
      timeInMinutes: text(specs?.timeInMinutes),
      drinks: [0, 1, 2].map((index) => recipe.drinks[index]?.id ?? ''),
      tastesLike: recipe.tastesLike ?? '',
    });
    this.form.controls.brew.patchValue({
      coffeeDoseInGrams: text(specs?.coffeeDoseInGrams),
      coffeeYieldInGrams: text(specs?.coffeeYieldInGrams),
      milkInMl: text(specs?.milkInMl),
      cupSizeInMl: text(specs?.cupSizeInMl),
    });
    this.fillLines(
      recipe.ingredients.map((item) => ({ name: item.name, quantityValue: text(item.quantityValue), unit: item.unit })),
      recipe.steps.map((step) => step.instruction),
    );
  }

  private fillLines(ingredients: { name: string; quantityValue: string; unit: string }[], steps: string[]): void {
    this.brew.ingredients.clear();
    this.brew.steps.clear();
    for (const item of ingredients.length ? ingredients : [{ name: '', quantityValue: '', unit: '' }]) {
      this.brew.ingredients.push(this.ingredientRow(item.name, item.quantityValue, item.unit));
    }
    for (const step of steps.length ? steps : ['']) {
      this.brew.steps.push(this.stepRow(step));
    }
  }

  private toDraft(): RecipeDraftDto {
    const { basics, brew } = this.form.getRawValue();
    return {
      title: basics.title.trim(),
      description: basics.description.trim(),
      category: basics.category as RecipeCategory,
      difficulty: basics.difficulty,
      timeInMinutes: toNumber(basics.timeInMinutes) ?? 0,
      coffeeDoseInGrams: toNumber(brew.coffeeDoseInGrams),
      coffeeYieldInGrams: toNumber(brew.coffeeYieldInGrams),
      milkInMl: toNumber(brew.milkInMl),
      cupSizeInMl: toNumber(brew.cupSizeInMl),
      tastesLike: basics.tastesLike.trim(),
      remixOfId: this.id() ? null : (this.remix() ?? null),
      ingredients: brew.ingredients.map((item) => ({
        name: item.name.trim(),
        quantityValue: toNumber(item.quantityValue) ?? 0,
        unit: item.unit.trim(),
      })),
      steps: brew.steps.map((step) => step.trim()),
      drinks: [...new Set(basics.drinks.filter((id) => id))],
      photos: this.photos().map((photo) => photo.id),
    };
  }

  private restoreDraft(): void {
    if (!this.isNew()) {
      return;
    }

    try {
      const saved = JSON.parse(this.storage?.getItem(draftKey) ?? 'null');
      if (saved) {
        this.fillLines(saved.brew.ingredients, saved.brew.steps);
        this.form.patchValue(saved);
        this.photos.set(saved.photos ?? []);
      }
    } catch {
      // A draft that cannot be read is not worth stopping for.
    }
  }

  private keepDraft(): void {
    if (this.isNew() && !this.done()) {
      this.keep(JSON.stringify({ ...this.form.getRawValue(), photos: this.photos() }));
    }
  }

  private keep(draft: string | null): void {
    try {
      if (draft) {
        this.storage?.setItem(draftKey, draft);
      } else {
        this.storage?.removeItem(draftKey);
      }
    } catch {
      // The browser does not allow storage; the form still works.
    }
  }
}
