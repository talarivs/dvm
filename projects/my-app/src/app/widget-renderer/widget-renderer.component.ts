import { AfterViewInit, Component, ElementRef, Input, OnDestroy, QueryList, Renderer2, ViewChildren, ViewContainerRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { ChartRendererService } from '@shared-lib/shared-services/chart-renderer.service';
import { ConfigService } from '@shared-lib/shared-services/config.service';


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
  subscription!: Subscription;


  constructor(
    private chartRendererService: ChartRendererService,
    private configService: ConfigService,
    private elementRef: ElementRef<HTMLElement>,
    private renderer: Renderer2
  ) { }

  ngAfterViewInit(): void {
    if (this.chartContainers.length > 0) {
      const container = this.chartContainers.first;
      const chart = this.charts;
      if (chart) {
        this.applyAlignment(chart?.alignment);
        this.chartRendererService.renderChart(chart.type, container, chart);
      }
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
  }
}

