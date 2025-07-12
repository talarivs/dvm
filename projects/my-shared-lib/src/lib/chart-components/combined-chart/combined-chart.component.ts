import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'lib-combined-chart',
  imports: [],
  templateUrl: './combined-chart.component.html',
  styleUrl: './combined-chart.component.scss',
})
export class CombinedChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  private resizeHandler = () => this.myChart?.resize();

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

  private loadAndRenderChart(filters?: any): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (!chartDom) return;

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }

    this.myChart.showLoading();

    this.configService.getConfig(this.data.apiUrl, filters).subscribe({
      next: (res) => {
        this.renderChart(res?.data);
        this.addResizeListener();
      },
      error: () => {
        this.myChart.showLoading();
      },
    });
  }

  private renderChart(chartData?: any): void {
    const series = this.data.chartConfig.map((cfg: any, index: any) => {
      const name = cfg.name || `Series ${index + 1}`;
      const data = chartData[`series${index + 1}`];

      switch (cfg.type) {
        case 'line':
          return {
            name,
            type: 'line',
            data,
            lineStyle: {
              color: cfg.linecolor || 'black',
              width: 2
            },
            areaStyle: cfg.bgcolor ? { color: cfg.bgcolor } : undefined,
            symbol: 'none'
          };

        case 'bar':
          return {
            name,
            type: 'bar',
            data,
            itemStyle: {
              color: cfg.barcolor || '#888'
            }
          };

        case 'scatter':
          return {
            name,
            type: 'scatter',
            data,
            symbolSize: function (data: any) {
              return data[2] || 10;
            },
            itemStyle: {
              color: cfg.scatterColor || 'gray',
              opacity: 0.8
            }
          };

        default:
          return {};
      }
    });

    const option = {
      title: {
        text: 'Comparison View',
        left: 'center',
      },
      tooltip: {
        trigger: 'axis',
      },
      // legend: {
      //   data: ['Series 1', 'Series 2', 'Series 3'],
      //   top: '10%',
      // },
      xAxis: {
        type: 'value',
        name: this.data.xAxisLabel,
        nameLocation: 'center',
        nameGap: 30,
      },
      yAxis: {
        type: 'value',
        name: this.data.yAxisLabel,
        nameGap: 50,
        nameLocation: 'center',
      },
      series: series,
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
    window.removeEventListener('resize', this.resizeHandler);
    this.myChart?.dispose();
  }
}
