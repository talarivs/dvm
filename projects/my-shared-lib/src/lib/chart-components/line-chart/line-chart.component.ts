import { AfterViewInit, Component, Input, OnInit } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ChartService } from '../../shared-services/chart.service';

@Component({
  selector: 'app-line-chart',
  standalone: true,
  imports: [],
  templateUrl: './line-chart.component.html',
  styleUrl: './line-chart.component.scss'
})
export class LineChartComponent implements AfterViewInit {
 @Input() data!: any;
  private myChart!: echarts.ECharts;


  private subscription!: Subscription;

  constructor(private chartService: ChartService) {}
   
 ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (chartDom) {
      this.myChart = echarts.init(chartDom);
      this.renderChart();
      this.addResizeListener();
    }
  }

  private renderChart(): void {
    const xAxisData = this.resolvePath(this.data, this.data.xAxis);
    const seriesData = this.resolvePath(this.data, this.data.series);

    const option = {
      // title: { text: this.data.title || '' },
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: xAxisData
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          type: 'line',
          data: seriesData,
          smooth: true,
          lineStyle: { width: 2 },
          itemStyle: { color: '#91cc75' }
        }
      ]
    };

    this.myChart.setOption(option);
  }

  private resolvePath(obj: any, path: string): any {
    return path.split('.').reduce((o, key) => (o ? o[key] : undefined), obj);
  }

  private addResizeListener(): void {
    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = (): void => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.handleResize);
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

//        const option = {
//         xAxis: {
//           type: 'category',
//           data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
//         },
//         yAxis: {
//           type: 'value'
//         },
//         series: [
//           {
//             data: [150, 230, 224, 218, 135, 147, 260],
//             type: 'line'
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
