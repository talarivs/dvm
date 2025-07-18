import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'app-horizontal-bar-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './horizontal-bar-chart.component.html',
  styleUrl: './horizontal-bar-chart.component.scss'
})
export class HorizontalBarChartComponent implements AfterViewInit, OnDestroy {

  @Input() data!: any;
  private myChart!: echarts.ECharts;
  private currentFilters: any = {};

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

    this.configService.getConfig(this.data.apiUrl, {
      ...filters,
      useQueryParams: this.data?.useQueryParams || false
    }).subscribe({
      next: (res) => {
        this.renderChart(res?.data);
        this.addResizeListener();
      },
      error: () => {
        this.myChart.showLoading();
      }
    });
  }

  formatStat(value: any): string {
    if (value === null || value === undefined || value === '') return '-';

    const numericValue = Number(value);
    if (isNaN(numericValue)) return '-';

    const prefix = this.data?.prefix || '';
    const absValue = Math.abs(numericValue);
    let formattedValue = '';
    let suffix = '';

    if (absValue >= 1e9) {
      formattedValue = (numericValue / 1e9).toFixed(2);
      suffix = 'B';
    } else if (absValue >= 1e6) {
      formattedValue = (numericValue / 1e6).toFixed(2);
      suffix = 'M';
    } else if (absValue >= 1e3) {
      formattedValue = (numericValue / 1e3).toFixed(2);
      suffix = 'K';
    } else {
      formattedValue = numericValue.toFixed(2);
    }

    return `${prefix}${formattedValue}${suffix}`;
  }


  private renderChart(chartData?: { category: string[]; value: number[] }): void {
    if (!this.data) return;

    const extendLeft = this.data.orientation === 'left';

    const option = {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        },
        formatter: (params: any) => {
          const data = params[0]; // since only one series
          const category = data?.name || '';
          const value = this.formatStat(data?.value);
          return `Engine Model:<strong>${category}</strong><br/>${value}`;
        }
      },
      grid: {
        left: '20px',
        right: '20px',
        top: '10px',
        bottom: '10px',
        containLabel: true
      },
      xAxis: {
        type: 'value',
        inverse: extendLeft,
        axisLabel: {
          show: false 
        },
        splitLine: {
          show: false
        }
      },
      yAxis: {
        type: 'category',
        data: chartData?.category || [],
        axisLabel: {
          formatter: (value: string) =>
            value.length > 10 ? value.slice(0, 10) + '…' : value
        }
      },
      series: [
        {
          type: 'bar',
          data: chartData?.value || [],
          itemStyle: {
            color: this.data.barColor || '#91CC75'
          },
          label: {
            show: true,
            position: (params: any) => {
              return params.value < 30 ? 'right' : 'insideRight';
            },
            color: 'black',
            formatter: (params: any) => {
              const value = params.value;
              return value < 30 ? '' : this.formatStat(value);
            }
          },
          emphasis: {
            label: {
              show: true
            }
          }
        }
      ]
    };



    this.myChart.setOption(option);
    setTimeout(() => this.myChart.hideLoading(), 1000);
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
