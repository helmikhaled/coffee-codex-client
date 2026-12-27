import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { CatalogApiService } from './catalog-api.service';
import { ReportLink } from '../reports/report-link';
import { googleMapsUrl } from './google-maps-url';

@Component({
  selector: 'app-search-page',
  imports: [RouterLink, ReportLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './search-page.html',
})
export class SearchPage {
  private readonly catalogApi = inject(CatalogApiService);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  /** From the address, so a search can be shared and the back button works. */
  readonly q = input<string>();
  readonly area = input<string>();

  protected readonly query = computed(() => (this.q() ?? '').trim().slice(0, 80));
  protected readonly areaSlug = computed(() => this.area() ?? '');

  protected readonly areas = rxResource({ stream: () => this.catalogApi.getAreas() });
  protected readonly results = rxResource({
    params: () => ({ query: this.query(), area: this.areaSlug() }),
    stream: ({ params }) => this.catalogApi.search(params.query, params.area),
  });

  protected search(query: string, area: string): void {
    void this.router.navigate([this.i18n.link('/search')], {
      queryParams: { q: query.trim() || null, area: area || null },
    });
  }

  protected readonly googleMapsUrl = googleMapsUrl;
}
