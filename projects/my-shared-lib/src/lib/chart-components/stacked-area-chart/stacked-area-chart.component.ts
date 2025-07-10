import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ChartConfigService } from '../../shared-services/chart-config.service';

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

  constructor(private chartService: ChartConfigService) { }

  ngAfterViewInit(): void {

    this.chartService.getChartConfig(this.data?.apiUrl).subscribe({
      next: (value) => {
        const chartDom = document.getElementById(this.data.widgetId);
        if (chartDom && value) {
          this.myChart = echarts.init(chartDom);
          this.myChart.showLoading();
          this.renderChart(value?.data);
          window.addEventListener('resize', this.resizeHandler);
        }
      },
      error: (err) => {
        this.myChart.showLoading();
      },
    })
  }

  private renderChart(chartData?: { category: string[]; series: any[] }): void {
    const series = chartData?.series.map((s: any) => ({
      name: s.name,
      type: s.type || 'line',
      stack: s.stack || 'Total',
      areaStyle: s.areaStyle || {},
      emphasis: { focus: 'series' },
      data: s.value // Use `value` as the actual series data
    }));

    const option = {
      tooltip: {
        trigger: 'axis'
      },
      legend: {
        data: series?.map(s => s.name)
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
      },
      yAxis: {
        type: 'value'
      },
      series
    };

    this.myChart.setOption(option);
    setTimeout(() => {
      this.myChart.hideLoading();
    }, 1000);
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeHandler);
    this.myChart?.dispose();
  }
}