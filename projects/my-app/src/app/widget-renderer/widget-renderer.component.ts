import { AfterViewInit, Component, ElementRef, Input, OnDestroy, QueryList, Renderer2, ViewChildren, ViewContainerRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { ChartRendererService } from '@shared-lib/shared-services/chart-renderer.service';
import { ConfigService } from '@shared-lib/shared-services/config.service';
import { GlobalFilterService } from '@shared-lib/shared-services/global-filter-service';


@Component({
  selector: 'app-widget-renderer',
  imports: [],
  standalone: true,
  templateUrl: './widget-renderer.component.html',
  styleUrl: './widget-renderer.component.scss'
})
export class WidgetRendererComponent implements AfterViewInit, OnDestroy {
  @Input() charts!: any;
  @ViewChildren('chartContainer', { read: ViewContainerRef })
  chartContainers!: QueryList<ViewContainerRef>;
  subscription!: Subscription;

  /** Whether the requiredFilterKey condition is satisfied (true = show chart) */
  requiredFilterMet = true;
  /** Display label for the required filter (used in placeholder message) */
  requiredFilterLabel = '';
  /** Tracks whether the chart has been rendered into the container */
  private chartRendered = false;
  private filterSub?: Subscription;

  constructor(
    private chartRendererService: ChartRendererService,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    private elementRef: ElementRef<HTMLElement>,
    private renderer: Renderer2
  ) { }

  ngAfterViewInit(): void {
    const chart = this.charts;
    if (!chart) return;

    this.applyAlignment(chart?.alignment);

    if (chart.requiredFilterKey) {
      // Set display label: use requiredFilterLabel if provided, otherwise capitalize the key
      this.requiredFilterLabel = chart.requiredFilterLabel
        || chart.requiredFilterKey.charAt(0).toUpperCase() + chart.requiredFilterKey.slice(1);

      // Check initial state
      this.evaluateRequiredFilter();

      // Subscribe to filter changes
      this.filterSub = this.globalFilterService.filter$.subscribe(() => {
        this.evaluateRequiredFilter();
      });
    } else {
      // No required filter — render immediately (existing behavior)
      this.renderChart();
    }
  }

  /**
   * Check whether the requiredFilterKey has exactly one value selected.
   * Renders or destroys the chart accordingly.
   */
  private evaluateRequiredFilter(): void {
    const key = this.charts?.requiredFilterKey;
    if (!key) return;

    const filters = this.globalFilterService.getCurrentFilters();
    const value = filters?.requestParams?.[key] ?? filters?.queryParams?.[key];
    const met = Array.isArray(value) && value.length >= 1;

    if (met && !this.chartRendered) {
      this.requiredFilterMet = true;
      this.renderChart();
    } else if (!met && this.chartRendered) {
      this.requiredFilterMet = false;
      // Destroy the chart component
      if (this.chartContainers?.first) {
        this.chartContainers.first.clear();
      }
      this.chartRendered = false;
    } else if (!met) {
      this.requiredFilterMet = false;
    }
  }

  private renderChart(): void {
    if (this.chartContainers?.length > 0 && this.charts) {
      const container = this.chartContainers.first;
      this.chartRendererService.renderChart(this.charts.type, container, this.charts);
      this.chartRendered = true;
    }
  }

  private applyAlignment(alignment?: string): void {
    const parent = this.elementRef.nativeElement.parentElement;
    if (!parent) {
      return;
    }

    const normalized = (alignment || '').toLowerCase();
    if (normalized === 'center') {
      this.renderer.setStyle(parent, 'margin-left', 'auto');
      this.renderer.setStyle(parent, 'margin-right', 'auto');
      return;
    }

    if (normalized === 'right') {
      this.renderer.setStyle(parent, 'margin-left', 'auto');
      this.renderer.setStyle(parent, 'margin-right', '0');
      return;
    }

    this.renderer.removeStyle(parent, 'margin-left');
    this.renderer.removeStyle(parent, 'margin-right');
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    this.filterSub?.unsubscribe();
  }
}

