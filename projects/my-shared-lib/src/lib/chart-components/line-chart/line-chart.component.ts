import { AfterViewInit, Component, Input, OnInit } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ChartConfigService } from '../../shared-services/chart-config.service';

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

  constructor(private chartService: ChartConfigService) {}
   
 ngAfterViewInit(): void {
    this.chartService.getChartConfig(this.data?.apiUrl).subscribe({
      next:(value) => {
        const chartDom = document.getElementById(this.data.widgetId);
        if (chartDom && value) {
          this.myChart = echarts.init(chartDom);
          this.myChart.showLoading();
          this.renderChart(value?.data);
          this.addResizeListener();
        }
      },
      error:(err) => {
         this.myChart.showLoading();
      },
    })    
  }

  private renderChart(chartData?: { category: string[]; value: number[] }): void {
    const option = {
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: chartData?.category
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          type: 'line',
          data: chartData?.value,
          smooth: true,
          lineStyle: { width: 2 },
          itemStyle: { color: '#91cc75' }
        }
      ]
    };

    this.myChart.setOption(option);
    setTimeout(() => {
      this.myChart.hideLoading();
    }, 1000);
   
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