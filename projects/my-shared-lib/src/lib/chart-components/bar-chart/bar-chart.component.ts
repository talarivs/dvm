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
  constructor(private chartService: ChartService) { }


  ngAfterViewInit(): void {
    this.chartService.getChartConfig(this.data?.apiUrl).subscribe({
      next: (value) => {
        const chartDom = document.getElementById(this.data.widgetId);
        if (chartDom && value) {
          this.myChart = echarts.init(chartDom);
          this.myChart.showLoading();
          this.renderChart(value?.data);
          this.addResizeListener();
        }
      },
      error: (err) => {
        this.myChart.showLoading();
      },
    })
  }

  private renderChart(chartData?: { category: string[]; value: number[] }): void {
    if (!this.data) return;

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
          type: 'bar',
          data: chartData?.value,
          itemStyle: { color: '#5470C6' }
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