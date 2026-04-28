import { AfterViewInit, Component, ElementRef, Input, OnDestroy, QueryList, Renderer2, ViewChild, ViewChildren, ViewContainerRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { CustomChartFilterHandlerService } from '@custom';
import { GlobalFilterComponent } from '@shared-lib/global-components/global-filter/global-filter.component';
import { ChartRendererService } from '@shared-lib/shared-services/chart-renderer.service';
import { ChartFilterHandlerService } from '@shared-lib/shared-services/chart-filter-handler.service';
import { ChartWrapperService } from '@shared-lib/shared-services/chart-wrapper.service';
import { GlobalFilterService } from '@shared-lib/shared-services/global-filter-service';
import { LocalWidgetFilterService } from '@shared-lib/shared-services/local-widget-filter.service';


@Component({
  selector: 'app-widget-renderer',
  imports: [GlobalFilterComponent],
  standalone: true,
  templateUrl: './widget-renderer.component.html',
  styleUrl: './widget-renderer.component.scss',
  providers: [
    LocalWidgetFilterService,
    { provide: GlobalFilterService, useExisting: LocalWidgetFilterService },
    ChartWrapperService,
    { provide: ChartFilterHandlerService, useClass: CustomChartFilterHandlerService },
  ],
})
export class WidgetRendererComponent implements AfterViewInit, OnDestroy {
  @Input() charts!: any;
  @ViewChild('localFilterDock', { read: ElementRef })
  localFilterDock?: ElementRef<HTMLElement>;
  @ViewChild('localFilterHost', { read: ElementRef })
  localFilterHost?: ElementRef<HTMLElement>;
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
    private globalFilterService: GlobalFilterService,
    private localWidgetFilterService: LocalWidgetFilterService,
    private elementRef: ElementRef<HTMLElement>,
    private renderer: Renderer2
  ) { }

  ngAfterViewInit(): void {
    const chart = this.charts;
    if (!chart) return;

    this.applyAlignment(chart?.alignment);
    this.localWidgetFilterService.setLocalFilterKeys(this.getLocalFilterKeys());
    this.syncLocalFilterPlacement();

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

  get hasLocalFilters(): boolean {
    return this.getLocalFilterKeys().length > 0;
  }

  get localFilterConfig(): any {
    return this.charts?.filters;
  }

  get localFilterPlacement(): 'above-card' | 'inside-card' {
    const rawPlacement = String(
      this.charts?.filters?.placement ||
      this.charts?.filters?.position ||
      'above-card',
    )
      .trim()
      .toLowerCase();

    return rawPlacement === 'inside-card' ? 'inside-card' : 'above-card';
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
      this.restoreLocalFilterDock();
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
      this.syncLocalFilterPlacement();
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
    this.restoreLocalFilterDock();
  }

  private getLocalFilterKeys(): string[] {
    return (this.charts?.filters?.content || [])
      .map((item: any) => String(item?.key || '').trim())
      .filter((key: string) => !!key);
  }

  private syncLocalFilterPlacement(): void {
    if (!this.hasLocalFilters) {
      return;
    }

    if (this.localFilterPlacement !== 'inside-card') {
      this.restoreLocalFilterDock();
      return;
    }

    const host = this.localFilterHost?.nativeElement;
    if (!host) {
      return;
    }

    this.renderer.addClass(host, 'inside-card');

    const target = this.resolveInsideCardTarget();
    if (!target) {
      this.restoreLocalFilterDock();
      return;
    }

    if (host.parentElement !== target) {
      this.insertFilterHost(target, host);
    }
  }

  private resolveInsideCardTarget(): HTMLElement | null {
    if (!this.chartRendered) {
      return null;
    }

    return this.elementRef.nativeElement.querySelector(
      '.card .card-body, .card-body, .scatter-chart-body, .chart-body, .tree-content',
    );
  }

  private insertFilterHost(target: HTMLElement, host: HTMLElement): void {
    const firstChild = target.firstChild;
    if (firstChild) {
      this.renderer.insertBefore(target, host, firstChild);
      return;
    }

    this.renderer.appendChild(target, host);
  }

  private restoreLocalFilterDock(): void {
    const host = this.localFilterHost?.nativeElement;
    const dock = this.localFilterDock?.nativeElement;

    if (!host || !dock) {
      return;
    }

    this.renderer.removeClass(host, 'inside-card');

    if (host.parentElement !== dock) {
      this.renderer.appendChild(dock, host);
    }
  }
}

