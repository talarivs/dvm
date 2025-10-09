import { AfterViewInit, Component, Input, OnDestroy, QueryList, ViewChildren, ViewContainerRef } from '@angular/core';
import { ChartRendererService } from '../../../../my-shared-lib/src/lib/shared-services/chart-renderer.service';
import { Subscription } from 'rxjs';
import { ConfigService } from '../../../../my-shared-lib/src/lib/shared-services/config.service';
import { GlobalFilterService } from '../../../../my-shared-lib/src/lib/shared-services/global-filter-service';

@Component({
  selector: 'app-widget-renderer',
  imports: [],
  standalone: true,
  templateUrl: './widget-renderer.component.html',
  styleUrl: './widget-renderer.component.scss'
})
export class WidgetRendererComponent implements AfterViewInit, OnDestroy {
  @Input() charts!: any
  @ViewChildren('chartContainer', { read: ViewContainerRef })
  chartContainers!: QueryList<ViewContainerRef>;

  private subscription!: Subscription;
  shouldDisplayWidget = true;

  constructor(
    private chartRendererService: ChartRendererService,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {}

  ngAfterViewInit(): void {
    // Subscribe to global filters
    this.subscription = this.globalFilterService.filter$.subscribe(filters => {
      this.checkWidgetVisibility(filters);

      if (this.shouldDisplayWidget && this.chartContainers.length > 0) {
        const container = this.chartContainers.first;
        this.chartRendererService.renderChart(this.charts.type, container, this.charts);
      } else {
        // Optionally clear widget if hidden
        this.chartContainers.first?.clear();
      }
    });
  }

  private checkWidgetVisibility(filters: any): void {
    const dependentFilters = this.charts?.dependsOnFilters;

    if (!dependentFilters || dependentFilters.length === 0) {
      this.shouldDisplayWidget = true; // No dependencies → always visible
      return;
    }

    this.shouldDisplayWidget = dependentFilters.every((depKey: string) => {
      const filterValue = filters?.requestParams?.[depKey] || filters?.queryParams?.[depKey];
      return filterValue !== null && filterValue !== undefined && filterValue !== '' && (!Array.isArray(filterValue) || filterValue.length > 0);
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
