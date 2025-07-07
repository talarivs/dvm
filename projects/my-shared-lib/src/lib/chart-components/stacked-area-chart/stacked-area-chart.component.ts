import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ChartService } from '../../shared-services/chart.service';

@Component({
  selector: 'app-stacked-area-chart',
  imports: [],
  templateUrl: './stacked-area-chart.component.html',
  styleUrl: './stacked-area-chart.component.scss'
})
export class StackedAreaChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  private subscription!: Subscription;
  private resizeHandler = () => this.myChart?.resize();

  constructor(private chartService: ChartService) { }

  ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (!chartDom) return;

    this.myChart = echarts.init(chartDom);
    this.renderChart();
    window.addEventListener('resize', this.resizeHandler);
  }

  private renderChart(): void {
    const xAxisData = this.resolvePath(this.data, this.data.xAxis); // e.g., data.category
    const seriesRaw = this.resolvePath(this.data, this.data.series); // e.g., data.series

    if (!xAxisData || !Array.isArray(seriesRaw)) {
      console.warn('Invalid xAxis or series data for stacked area chart');
      return;
    }

    const series = seriesRaw.map((s: any) => ({
      name: s.name,
      type: s.type || 'line',
      stack: s.stack || 'Total',
      areaStyle: s.areaStyle || {},
      emphasis: { focus: 'series' },
      data: s.value // Use `value` as the actual series data
    }));

    const option = {
      title: {
        text: this.data.title || ''
      },
      tooltip: {
        trigger: 'axis'
      },
      legend: {
        data: series.map(s => s.name)
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: xAxisData
      },
      yAxis: {
        type: 'value'
      },
      series
    };

    this.myChart.setOption(option);
  }

  private resolvePath(obj: any, path: string): any {
    return path?.split('.').reduce((acc, key) => acc?.[key], obj);
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeHandler);
    this.myChart?.dispose();
  }
}
//   ngAfterViewInit(): void {
//     this.initializeChart(this.chartService.getSelectedYear());
//     this.addResizeListener();

//     this.subscription = this.chartService.selection$.subscribe((year) => {
//       this.updateChartForYear(year);
//     });
//   }

//   private initializeChart(year: number): void {
//     const chartDom = document.getElementById(this.data.widgetId);
//     if (chartDom) {
//       if (this.myChart) {
//         this.myChart.dispose();
//       }

//       this.myChart = echarts.init(chartDom);
//       this.updateChartForYear(year);
//     }
//   }

//   private updateChartForYear(year: number): void {
//     const config = this.data.chartDataByYear?.[year];
//     if (!config) {
//       console.warn('No stacked area chart data found for year:', year);
//       return;
//     }

//     const option = {
//       tooltip: {
//         trigger: 'axis'
//       },
//       legend: {
//         data: config.series.map((s: any) => s.name)
//       },
//       grid: {
//         left: '3%',
//         right: '4%',
//         bottom: '3%',
//         containLabel: true
//       },
//       xAxis: config.xAxis,
//       yAxis: config.yAxis,
//       series: config.series
//     };

//     this.myChart.setOption(option);
//   }

//   private addResizeListener(): void {
//     window.addEventListener('resize', this.handleResize);
//   }

//   private handleResize = (): void => {
//     if (this.myChart) {
//       this.myChart.resize();
//     }
//   };

//   ngOnDestroy(): void {
//     window.removeEventListener('resize', this.handleResize);
//     this.subscription?.unsubscribe();
//     this.myChart?.dispose();
//   }
// }