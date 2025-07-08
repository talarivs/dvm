import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, NgModule, OnInit } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ChartService } from '../../shared-services/chart.service';
import { HttpClient } from '@angular/common/http';
@Component({
  selector: 'app-bar-chart',
  imports: [CommonModule],
  templateUrl: './bar-chart.component.html',
  styleUrl: './bar-chart.component.scss'
})
export class BarChartComponent implements AfterViewInit {

  @Input() data!: any;
  private myChart!: echarts.ECharts;


  private sub!: Subscription;
  constructor(private chartService: ChartService, private http: HttpClient) { }

  // ngAfterViewInit(): void {


  //   this.initializeChart();
  //   this.addResizeListener();
  // }

ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (chartDom) {
      this.myChart = echarts.init(chartDom);

      // this.sub = this.chartService.selectionValue$.subscribe(() => {
      //   this.renderChart();
      // });

      // Initial render
      this.renderChart();
    }
  }

 private renderChart(): void {
  if (!this.data) return;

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
        type: 'bar',
        data: seriesData,
        itemStyle: { color: '#5470C6' }
      }
    ]
  };

  this.myChart.setOption(option);
}

 resolvePath(obj: any, path: string): any {
  try {
    return path.split('.').reduce((acc, part) => acc && acc[part], obj);
  } catch (e) {
    console.error('Failed to resolve path:', path);
    return [];
  }
}
  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.myChart?.dispose();
  }
}



//   private initializeChart(): void {
//     const chartDom = document.getElementById(this.data.widgetId);
//     if (chartDom) {
//       if (this.myChart) {
//         this.myChart.dispose();
//       }

//       this.myChart = echarts.init(chartDom);

//       // this.updateChartForYear(this.selectedYear); //added this line for dropdown selection and show data according

//       const option = {
//         xAxis: {
//           type: 'category',
//           data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
//         },
//         yAxis: {
//           type: 'value'
//         },
//         series: [
//           {
//             data: [120, 200, 150, 80, 70, 110, 130],
//             type: 'bar'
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
