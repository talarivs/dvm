import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription, combineLatest } from 'rxjs';
import { ChartConfigService } from '../../shared-services/chart-config.service';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-waterfall-chart',
  imports: [],
  templateUrl: './waterfall-chart.component.html',
  styleUrl: './waterfall-chart.component.scss'
})
export class WaterfallChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  private subscription!: Subscription;
  private resizeHandler = () => this.myChart?.resize();

  constructor(private chartService: ChartConfigService, private http: HttpClient) { }


  ngAfterViewInit(): void {
    this.chartService.getChartConfig(this.data?.apiUrl).subscribe({
      next: (value) => {
        const chartDom = document.getElementById(this.data.widgetId);
        if (chartDom && value) {
          this.myChart = echarts.init(chartDom);
          this.myChart.showLoading();
          this.renderChart(value?.data);
          window.addEventListener('resize', this.resizeChart);
        }
      },
      error: (err) => {
        this.myChart.showLoading();
      },
    })
  }

  private renderChart(chartData?: { category: string[]; series: any[] }): void {

    const option = {
      title: {
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: function (params: any) {
          let tar;
          if (params[1] && params[1].value !== '-') {
            tar = params[1];
          } else {
            tar = params[2];
          }
          return `${tar.name}<br/>${tar.seriesName} : ${tar.value}`;
        }
      },
      legend: {
        data: ['Expenses', 'Income']
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
      },
      yAxis: {
        type: 'value'
      },
      series: chartData?.series
    };

    this.myChart.setOption(option);
    setTimeout(() => {
      this.myChart.hideLoading();
    }, 1000);
  }

  private resizeChart = () => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeChart);
    this.myChart?.dispose();
  }
}