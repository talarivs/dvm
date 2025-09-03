import { CommonModule } from '@angular/common';
import { Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { DataErrorComponent } from '../../global-components/data-error/data-error.component';
import { Subject, takeUntil } from 'rxjs';
import { GlobalService } from '../../shared-services/global.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-line-column-chart',
  standalone: true,
  imports: [CommonModule, DataErrorComponent],
  templateUrl: './line-column-chart.component.html',
  styleUrl: './line-column-chart.component.scss'
})
export class LineColumnChartComponent implements OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  public hasError = false;
  public errorMessage = '';
  private unSubscribe$: Subject<void> = new Subject();
  private chartData: any = null;

  constructor(
    private configService: ConfigService,
    private filterState: GlobalService,
    private router: Router
  ) { }

  private destroy$ = new Subject<void>();

  ngAfterViewInit() {
    this.filterState.filters$
      .pipe(takeUntil(this.destroy$))
      .subscribe(filters => {
        if (filters?.widgetId === this.data.widgetId) return;
        setTimeout(() => this.loadAndRenderChart(filters), 0);
      });
  }

  private loadAndRenderChart(filters?: any): void {
    const chartDom = document.getElementById(this.data?.widgetId);
    if (!chartDom) return;

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }
    this.myChart.showLoading();
    this.configService.getConfig(this.data.apiUrl)
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res) => {
          this.chartData = this.data?.dataKey ? res[this.data.dataKey] : res;

          // Handle empty or invalid data
          const isEmpty =
            !this.chartData ||
            !this.chartData.categories?.length;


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
        }
      });
  }

  private renderChart(fullData: any): void {
    if (!fullData) return;
    const option = {
      tooltip: { trigger: 'axis' },
      legend: {
        data: this.data.series.map((s: any) => s.name)
      },
      xAxis: {
        type: 'category',
        data: fullData.categories,
        axisLabel: {
          interval: 0,
          formatter: function (value: string) {
            return value.split(" ").join("\n"); // break at space
          }
        }
      },
      yAxis: this.data.series.map((s: any) => ({
        type: "value",
        name: s.name

      })),
      series: this.data.series.map((s: any) => ({
        // label: {
        //   show: true,         
        //   position: "top",
        //   formatter: "{c}"
        // },
        name: s.name,
        type: s.type,
        data: fullData.values[s.dataKey],
        yAxisIndex: s.yAxisIndex,
        barWidth: 20,
        color: s.color
      }))
    };
    this.myChart.setOption(option);
    this.myChart.on('click', (params: any) => {

      if (params.seriesType === 'bar' || params.seriesType === 'line') {
        //   this.router.navigate(['/spend-analysis-view'], {
        //     queryParams: {
        //       category: params.name, 
        //       value: params.value, 
        //       series: params.seriesName 
        //     }
        //   });
        this.filterState.updateFilterSelection(
          { source: ['Field Action Plan'] },
          this.data.widgetId // pass the widgetId
        )
      }
    });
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