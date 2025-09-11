import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'app-scatter-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './scatter-chart.component.html',
  styleUrls: ['./scatter-chart.component.scss']
})
export class ScatterChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {
    this.globalFilterService.filter$.subscribe((filters) => {
      if (Object.keys(filters).length !== 0) {
        this.loadAndRenderChart(filters);
      }
    });
  }

  ngAfterViewInit(): void {
    this.loadAndRenderChart();
  }

  // private loadAndRenderChart(filters?: any): void {
  //   const chartDom = document.getElementById(this.data.widgetId);
  //   if (!chartDom) return;

  //   if (!this.myChart) {
  //     this.myChart = echarts.init(chartDom);
  //   }

  //   this.myChart.showLoading();

  //   this.configService.getConfig(this.data.apiUrl, filters).subscribe({
  //     next: (res) => {
  //       this.renderChart(res?.data);
  //       console.log('Scatter chart data loaded:', res?.data);
  //       this.addResizeListener();
  //     },
  //     error: () => {
  //       this.myChart.showLoading();
  //     }
  //   });
  // }

  // private renderChart(chartData?: { points: [number, number][] }): void {
  //   if (!this.data) return;

  //   const option: echarts.EChartsOption = {
  //     tooltip: {
  //       trigger: 'item',
  //       formatter: (params: any) => `X: ${params.value[0]} <br>Y: ${params.value[1]}`
  //     },
  //     xAxis: { type: 'value' },
  //     yAxis: { type: 'value' },
  //     series: [
  //       {
  //         type: 'scatter',
  //         symbolSize: 12,
  //         data: chartData?.points || [],
  //         itemStyle: { color: '#91cc75' }
  //       }
  //     ]
  //   };

  //   this.myChart.setOption(option);
  //   setTimeout(() => this.myChart.hideLoading(), 1000);
  // }

private loadAndRenderChart(filters?: any): void {
  const chartDom = document.getElementById(this.data.widgetId);
  if (!chartDom) return;

  if (!this.myChart) {
    this.myChart = echarts.init(chartDom);
  }

  this.myChart.showLoading();

  this.configService.getConfig(this.data.apiUrl, filters).subscribe({
    next: (res) => {
      const pointsData = res?.data?.points;
      if (!pointsData) {
        console.error('No points data:', res);
        this.myChart.hideLoading();
        return;
      }

      // actual point
      const actualPoints = pointsData.actual ? [pointsData.actual] : [];

      // other points
      const normalPoints = pointsData.scenerios || [];

      this.renderChart({ points: normalPoints, actualPoints });
      this.addResizeListener();
    },
    error: () => {
      this.myChart.showLoading();
    }
  });
}



 private renderChart(chartData?: { points: any[]; actualPoints?: any[] }): void {
  if (!this.data) return;

  const highlightActual = this.data.highlightActual === true;
  const normalPoints = chartData?.points || [];
  const actualPoints = highlightActual ? chartData?.actualPoints || [] : [];

  console.log('Rendering scatter chart with data:', normalPoints, actualPoints);

  const series: echarts.SeriesOption[] = [
    {
      type: 'scatter',
      symbolSize: 12,
      data: normalPoints,
      itemStyle: { color: '#91cc75' }
    }
  ];

  if (highlightActual && actualPoints.length > 0) {
    series.push({
      type: 'scatter',
      symbolSize: 14,
      data: actualPoints,
      itemStyle: { color: '#d9534f' },
      emphasis: { itemStyle: { borderColor: '#000', borderWidth: 2 } }
    });
  }

  const option: echarts.EChartsOption = {
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        const value = params.value || [];
        return `X: ${value[0] || ''} <br>Y: ${value[1] || ''} <br>${value[2] || ''}`;
      }
    },
    xAxis: { type: 'value' },
    yAxis: { type: 'value' },
    series
  };

  this.myChart.setOption(option);
  this.myChart.hideLoading();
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
