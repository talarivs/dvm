import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
<<<<<<< HEAD
// import { ChartService } from '../../shared-services/chart.service';
=======
>>>>>>> origin/develop
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-horizontal-bar-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './horizontal-bar-chart.component.html',
  styleUrl: './horizontal-bar-chart.component.scss'
})
export class HorizontalBarChartComponent implements AfterViewInit {

  @Input() data!: any;
  private myChart!: echarts.ECharts;
  private sub!: Subscription;

  constructor(private http: HttpClient) { }

  ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (chartDom) {
      this.myChart = echarts.init(chartDom);
      this.renderChart();
    }
  }

  private renderChart(): void {
    if (!this.data) return;

    const yAxisData = this.resolvePath(this.data, this.data.xAxis); // yAxis holds categories in horizontal bar
    const seriesData = this.resolvePath(this.data, this.data.series);

    const extendLeft = this.data.orientation === 'left';
    const option = {
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'value',
        inverse: extendLeft  // true if orientation is 'left'
      },
      yAxis: {
        type: 'category',
        data: yAxisData
      },
      series: [
        {
          type: 'bar',
          data: seriesData,
          itemStyle: {
            color: this.data.barColor || '#91CC75'  
          }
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
