import { AfterViewInit, Component, Input } from '@angular/core';
import * as echarts from 'echarts';
import { ChartService } from '../../shared-services/chart.service';
import { Subscription } from 'rxjs';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-bubble-chart',
  imports: [],
  standalone: true,
  templateUrl: './bubble-chart.component.html',
  styleUrl: './bubble-chart.component.scss'
})
export class BubbleChartComponent implements AfterViewInit {
  @Input() data!: any;
  private myChart!: echarts.ECharts;

  private subscription!: Subscription;

  constructor(private chartService: ChartService) { }

  ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (chartDom) {
      this.myChart = echarts.init(chartDom);
      this.renderChart();
      window.addEventListener('resize', this.resizeChart);
    }
  }

 private renderChart(): void {
  const seriesData = this.resolvePath(this.data, this.data.series);  // ✅ FIXED HERE

  console.log('Series Data:', seriesData);  // ← should show your point array

  const option = {
    title: { text: this.data.title || '' },
    tooltip: {
      trigger: 'item',
      formatter: function (params: any) {
        const [gdp, lifeExp, pop, country] = params.data;
        return `
          <strong>${country}</strong><br/>
          GDP: ${gdp}<br/>
          Life Expectancy: ${lifeExp}<br/>
          Population: ${pop}
        `;
      }
    },
    xAxis: {
      name: this.data.xAxis || 'GDP',
      scale: true,
      min: 0
    },
    yAxis: {
      name: this.data.yAxis || 'Life Expectancy',
      scale: true,
      min: 60
    },
    series: [
      {
        type: 'scatter',
        data: seriesData,
        symbolSize: function (data: any[]) {
          return Math.sqrt(data[2]) / 100;  // Adjust as needed
        },
        emphasis: {
          focus: 'series',
          label: {
            show: true,
            formatter: (param: any) => param.data[3],
            position: 'top'
          }
        },
        itemStyle: { color: '#5470C6' }
      }
    ]
  };

  this.myChart.setOption(option);
}


  private resolvePath(obj: any, path: string): any {
    return path.split('.').reduce((o, key) => (o ? o[key] : undefined), obj);
  }

  private resizeChart = () => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeChart);
    this.myChart?.dispose();
  }
}




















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
//         // backgroundColor: new echarts.graphic.RadialGradient(0.3, 0.3, 0.8, [
//         //   {
//         //     offset: 0,
//         //     color: '#f7f8fa'
//         //   },
//         //   {
//         //     offset: 1,
//         //     color: '#cdd0d5'
//         //   }
//         // ]),
//         title: {
//           // text: 'Life Expectancy and GDP by Country',
//           left: '5%',
//           top: '3%'
//         },
//         legend: {
//           right: '10%',
//           top: '3%',
//           data: ['1990', '2015']
//         },
//         grid: {
//           left: '8%',
//           top: '10%'
//         },
//         xAxis: {
//           splitLine: {
//             lineStyle: {
//               type: 'dashed'
//             }
//           }
//         },
//         yAxis: {
//           splitLine: {
//             lineStyle: {
//               type: 'dashed'
//             }
//           },
//           scale: true
//         },
//         series: [
//           {
//             name: '1990',
//             data: this.data[0],
//             type: 'scatter',
//             symbolSize: function (data: number[]) {
//               return Math.sqrt(data[2]) / 5e2;
//             },
//             emphasis: {
//               focus: 'series',
//               label: {
//                 show: true,
//                 formatter: function (param: any) {
//                   return param.data[3];
//                 },
//                 position: 'top'
//               }
//             },
//             itemStyle: {
//               shadowBlur: 10,
//               shadowColor: 'rgba(120, 36, 50, 0.5)',
//               shadowOffsetY: 5,
//               color: new echarts.graphic.RadialGradient(0.4, 0.3, 1, [
//                 {
//                   offset: 0,
//                   color: 'rgb(251, 118, 123)'
//                 },
//                 {
//                   offset: 1,
//                   color: 'rgb(204, 46, 72)'
//                 }
//               ])
//             }
//           },
//           {
//             name: '2015',
//             data: this.data[1],
//             type: 'scatter',
//             symbolSize: function (data: number[]) {
//               return Math.sqrt(data[2]) / 5e2;
//             },
//             emphasis: {
//               focus: 'series',
//               label: {
//                 show: true,
//                 formatter: function (param: any) {
//                   return param.data[3];
//                 },
//                 position: 'top'
//               }
//             },
//             itemStyle: {
//               shadowBlur: 10,
//               shadowColor: 'rgba(25, 100, 150, 0.5)',
//               shadowOffsetY: 5,
//               color: new echarts.graphic.RadialGradient(0.4, 0.3, 1, [
//                 {
//                   offset: 0,
//                   color: 'rgb(129, 227, 238)'
//                 },
//                 {
//                   offset: 1,
//                   color: 'rgb(25, 183, 207)'
//                 }
//               ])
//             }
//           }
//         ]
//       };

//       option && this.myChart.setOption(option);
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
