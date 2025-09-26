import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { auditTime, filter, Subject, takeUntil } from 'rxjs';
import { GlobalService } from '../../shared-services/global.service';
import { DataErrorComponent } from '../../global-components/data-error/data-error.component';
import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-bubble-chart',
  imports: [DataErrorComponent, CommonModule],
  standalone: true,
  templateUrl: './bubble-chart.component.html',
  styleUrl: './bubble-chart.component.scss',
})
export class BubbleChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  public hasError = false;
  public errorMessage = '';
  private unSubscribe$: Subject<void> = new Subject();
  private chartData: any = null;
  constructor(
    private configService: ConfigService,
    private filterState: GlobalService
  ) { }

  private destroy$ = new Subject<void>();

  ngAfterViewInit() {
    this.filterState.filters$
      .pipe(
        // short delay to collect rapid emissions
        auditTime(1000),
        filter((filters) => filters !== null && filters !== undefined),
        takeUntil(this.destroy$)
      )
      .subscribe((filters) => {
        if (filters?.widgetId === this.data.widgetId) return;
        this.loadAndRenderChart(filters.filter);
      });
  }

  private loadAndRenderChart(filters?: any): void {
    const chartDom = document.getElementById(this.data?.widgetId);
    if (!chartDom) return;

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }
    this.myChart.showLoading();
    this.configService
      .getApi(this.data.apiUrl, this.data.functionName, filters, this.data)
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res) => {
          this.chartData = this.data?.responseKey
            ? res[this.data.responseKey]
            : res;
          // Handle empty or invalid data
          const isEmpty = !this.chartData || !this.chartData.length;

          if (isEmpty) {
            this.hasError = true;
            this.errorMessage = 'No data found for the selected filters.';
            this.myChart.clear();
          } else {
            this.hasError = false;
            this.renderChart(this.chartData);
          }

          this.myChart.hideLoading();
          window.addEventListener('resize', this.resizeChart);
        },
        error: (err) => {
          this.hasError = true;
          this.errorMessage = 'No Data available for the chart.';
          this.myChart?.clear();
          this.myChart.hideLoading();
        },
      });
  }

  private renderChart(chartData?: any): void {
    const option = {
      tooltip: {
        show: true,
        trigger: 'item',
        formatter: (params: any) => {
          const x = params.value[0];
          const y = params.value[1];
          const label = params.value[2];
          return `
          <div>
            <strong>${label || ''}</strong><br/>
            ${this.data.xAxis}: ${x}<br/>
            ${this.data.yAxis}: ${y}
          </div>
        `;
        }
      },
      xAxis: {
        name: this.data.xAxis,
        type: 'value',
        nameLocation: 'middle',
        nameGap: 30,
        nameTextStyle: {
          fontWeight: 600,
          fontSize: 14,
        },
      },
      yAxis: {
        name: this.data.yAxis,
        scale: true,
        nameLocation: 'middle',
        nameGap: 50,
        nameTextStyle: {
          fontWeight: 600,
          fontSize: 14,
        },
      },
      dataZoom: [
        { type: 'inside', xAxisIndex: 0 },
        { type: 'inside', yAxisIndex: 0 },
      ],
      series: [
        {
          symbolSize: 15,
          data: this.chartData.map((p: any) => [p.x, p.y, p.label]), //map x, y, label
          type: 'scatter',
          label: {
            show: true,
            position: 'top',
            fontSize: 10,
            formatter: (params: any) => params.data[2],
          },
          itemStyle: {
            color: new echarts.graphic.RadialGradient(0.4, 0.3, 1, [
              { offset: 0, color: '#E6F0FF' },
              { offset: 0.5, color: '#0066CC' },
              { offset: 1, color: '#00264D' },
            ]),
          },
          labelLayout: { hideOverlap: true, dy: 5 },

        },
      ],
    };

    this.myChart.setOption(option);
    setTimeout(() => this.myChart.hideLoading(), 500);
  }

  private addResizeListener(): void {
    window.addEventListener('resize', this.resizeChart);
  }
  private resizeChart = () => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
    this.myChart?.dispose();
    window.removeEventListener('resize', this.resizeChart);
    this.destroy$.next();
    this.destroy$.complete();
  }
}
