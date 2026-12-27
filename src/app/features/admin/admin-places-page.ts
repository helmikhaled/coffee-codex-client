import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CatalogApiService } from '../search/catalog-api.service';

@Component({
  selector: 'app-admin-places-page',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="section-title">Cafes</h2>
    <p class="mt-2 max-w-2xl text-soft">
      Adds new cafes from OpenStreetMap and updates the ones already here. Cafes that you hide stay
      hidden, and nothing is deleted. It can take a minute.
    </p>
    <button
      type="button"
      class="btn-primary mt-4"
      [disabled]="isImporting()"
      (click)="importPlaces()"
    >
      {{ isImporting() ? 'Updating…' : 'Update cafes from the map' }}
    </button>
    <p role="status" class="mt-3 text-ink">{{ message() }}</p>
  `,
})
export class AdminPlacesPage {
  private readonly catalogApi = inject(CatalogApiService);

  protected readonly isImporting = signal(false);
  protected readonly message = signal('');

  protected async importPlaces(): Promise<void> {
    this.isImporting.set(true);
    this.message.set('');
    try {
      const { added, updated, goneFromMap } = await firstValueFrom(this.catalogApi.importPlaces());
      this.message.set(`${added} added, ${updated} updated, ${goneFromMap} no longer on the map.`);
    } catch (error) {
      const reason =
        error instanceof HttpErrorResponse && error.status === 502 ? error.error?.detail : null;
      this.message.set(reason ?? 'The cafes were not updated. Please try again.');
    } finally {
      this.isImporting.set(false);
    }
  }
}
