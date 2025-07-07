import { AfterViewInit, Component, Input, OnDestroy, OnInit, QueryList, ViewChild, ViewChildren, ViewContainerRef } from '@angular/core';
import { ChartRendererService } from '../../../../my-shared-lib/src/lib/shared-services/chart-renderer.service';
import { ChartService } from '../../../../my-shared-lib/src/lib/shared-services/chart.service';
import { Subscription } from 'rxjs';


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
    private chartService: ChartService
  ) { }

  ngAfterViewInit(): void {
    if (this.chartContainers.length > 0) {
      const container = this.chartContainers.first;
      const chart = this.charts;
      if (chart) {
        this.chartService.getWidgetData(chart.widgetId).subscribe(
          res => {
            const chartConfiguration = res;

            const chartWithData = {
              ...chart,
              ...chartConfiguration?.chart  // specifically pass chart config for bubble charts
            };

            this.chartRendererService.renderChart(chart.type, container, chartWithData);
          }
        )
      }
    }
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}

