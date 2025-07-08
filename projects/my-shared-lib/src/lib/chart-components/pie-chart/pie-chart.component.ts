import { AfterViewInit, Component, Input, OnDestroy, OnInit } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ChartService } from '../../shared-services/chart.service';

@Component({
  selector: 'app-pie-chart',
  templateUrl: './pie-chart.component.html',
  styleUrls: ['./pie-chart.component.scss']
})
export class PieChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  private resizeHandler = () => this.myChart?.resize();

  private subscription!: Subscription;
  constructor(private chartService: ChartService) { }

 ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (!chartDom) return;

    this.myChart = echarts.init(chartDom);
    this.renderChart();
    window.addEventListener('resize', this.resizeHandler);
  }

  private renderChart(): void {
    const seriesData = this.resolvePath(this.data, this.data.series); // e.g., "data"

    if (!seriesData || !Array.isArray(seriesData)) {
      console.warn('Invalid series data for pie chart');
      return;
    }

    const option = {
      title: {
        // text: this.data.title || '',
        left: 'center'
      },
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b} : {c} ({d}%)'
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        data: seriesData.map((item: any) => item.name)
      },
      series: [
        {
          name: this.data.title || '',
          type: 'pie',
          radius: '50%',
          data: seriesData,
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          }
        }
      ]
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

// ngAfterViewInit(): void {
//     this.initializeChart(this.chartService.getSelectedYear());
//     this.addResizeListener();

//     // Subscribe to year changes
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
//     const seriesData = this.data.chartDataByYear?.[year];
//     if (!seriesData) {
//       console.warn('No pie chart data for year', year);
//       return;
//     }

//     const option = {
//       tooltip: { trigger: 'item' },
//       legend: {
//         top: '5%',
//         left: 'center'
//       },
//       series: [
//         {
//           name: 'Access From',
//           type: 'pie',
//           radius: ['40%', '70%'],
//           avoidLabelOverlap: false,
//           itemStyle: {
//             borderRadius: 10,
//             borderColor: '#fff',
//             borderWidth: 2
//           },
//           label: { show: false, position: 'center' },
//           emphasis: {
//             label: {
//               show: true,
//               fontSize: 24,
//               fontWeight: 'bold'
//             }
//           },
//           labelLine: { show: false },
//           data: seriesData
//         }
//       ]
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

//        const option = {
//         tooltip: {
//           trigger: 'item'
//         },
//         legend: {
//           top: '5%',
//           left: 'center'
//         },
//         series: [
//           {
//             name: 'Access From',
//             type: 'pie',
//             radius: ['40%', '70%'],
//             avoidLabelOverlap: false,
//             itemStyle: {
//               borderRadius: 10,
//               borderColor: '#fff',
//               borderWidth: 2
//             },
//             label: {
//               show: false,
//               position: 'center'
//             },
//             emphasis: {
//               label: {
//                 show: true,
//                 fontSize: 40,
//                 fontWeight: 'bold'
//               }
//             },
//             labelLine: {
//               show: false
//             },
//             data: [
//               { value: 1048, name: 'Search Engine' },
//               { value: 735, name: 'Direct' },
//               { value: 580, name: 'Email' },
//               { value: 484, name: 'Union Ads' },
//               { value: 300, name: 'Video Ads' }
//             ]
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
