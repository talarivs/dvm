import { AfterViewInit, Component, Input, OnInit } from '@angular/core';
import * as echarts from 'echarts';
import { combineLatest, Subscription } from 'rxjs';
import { ChartConfigService } from '../../shared-services/chart-config.service';

@Component({
  selector: 'app-count',
  imports: [],
  templateUrl: './count.component.html',
  styleUrl: './count.component.scss'
})
export class CountComponent implements AfterViewInit {
  @Input() data!: any;
  private myChart!: echarts.ECharts;

  private subscription!: Subscription;

  constructor(private chartService: ChartConfigService) { }

  ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (chartDom) {
      this.myChart = echarts.init(chartDom);
    }

    this.subscription = combineLatest([
      this.chartService.selectionType$,
      this.chartService.selectionValue$
    ]).subscribe(([type, value]) => {
      this.renderChart(type, value);
    });

    // Initial load
    this.renderChart(
      this.chartService.getSelectionType(),
      this.chartService.getSelectedValue()
    );

    this.addResizeListener();
  }

  private renderChart(type: 'year' | 'region', value: string | number): void {
    const config =
      type === 'year'
        ? this.data.chartDataByYear?.[value]
        : this.data.chartDataByRegion?.[value];

    if (!config) {
      console.warn('No step-line chart config found for', type, value);
      return;
    }

    this.chartService.getChartConfig(config.apiUrl).subscribe((loadedData) => {
      const xAxis = this.resolvePath(loadedData, config.xAxis);
      const yAxis = config.yAxis;

      const series = config.series.map((s: any) => ({
        ...s,
        data: this.resolvePath(loadedData, s.dataKey)
      }));

      const option = {
        tooltip: { trigger: 'axis' },
        legend: {
          data: series.map((s: any) => s.name)
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis,
        yAxis,
        series
      };

      this.myChart.setOption(option, true);
    });
  }

  private resolvePath(obj: any, path: string): any {
    return path.split('.').reduce((acc, part) => acc?.[part], obj);
  }

  private addResizeListener(): void {
    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = (): void => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.handleResize);
    this.subscription?.unsubscribe();
    this.myChart?.dispose();
  }
}


// ngAfterViewInit(): void {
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
//       console.warn('Step line chart data not found for year:', year);
//       return;
//     }

//     const option = {
//       tooltip: { trigger: 'axis' },
//       legend: { data: config.series.map((s: any) => s.name) },
//       grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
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
//     if (this.myChart) {
//       this.myChart.dispose();
//     }
//   }
// }
















//   ngAfterViewInit(): void {
//     this.initializeChart();
//     this.addResizeListener();
//   }

//   private initializeChart(): void {
//     const chartDom = document.getElementById(this.data.widgetId);
//     if (chartDom) {
//       if (this.myChart) {
//         this.myChart.dispose();
//       }

//       this.myChart = echarts.init(chartDom);

//       const option = {
//         title: {
//           // text: 'Step Line'
//         },
//         tooltip: {
//           trigger: 'axis'
//         },
//         legend: {
//           data: ['Step Start', 'Step Middle', 'Step End']
//         },
//         grid: {
//           left: '3%',
//           right: '4%',
//           bottom: '3%',
//           containLabel: true
//         },
//         toolbox: {
//           feature: {
//             saveAsImage: {}
//           }
//         },
//         xAxis: {
//           type: 'category',
//           data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
//         },
//         yAxis: {
//           type: 'value'
//         },
//         series: [
//           {
//             name: 'Step Start',
//             type: 'line',
//             step: 'start',
//             data: [120, 132, 101, 134, 90, 230, 210]
//           },
//           {
//             name: 'Step Middle',
//             type: 'line',
//             step: 'middle',
//             data: [220, 282, 201, 234, 290, 430, 410]
//           },
//           {
//             name: 'Step End',
//             type: 'line',
//             step: 'end',
//             data: [450, 432, 401, 454, 590, 530, 510]
//           }
//         ]
//       };

//       this.myChart.setOption(option);
//     } else {
//       console.error('Chart container not found!');
//     }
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
//     // Clean up resize listener and dispose of the chart instance
//     window.removeEventListener('resize', this.handleResize);
//     if (this.myChart) {
//       this.myChart.dispose();
//     }
//   }
// }
