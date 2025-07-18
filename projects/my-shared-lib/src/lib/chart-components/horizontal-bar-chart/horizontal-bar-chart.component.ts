import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { formatStat, commaSeparatedValue } from '../../utils/format.utils';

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
          const data = params[0];
          const category = data?.name || '';
          const value = data?.value || 0;

          const formattedValue = this.data?.useCommaStat
            ? commaSeparatedValue(value)
            : value;

          return `Engine Model:<strong>${category}<br/>opportunity: </strong>${formattedValue}`;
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
              if (value < 30) return '';

              if (this.data?.useFormatStat) {
                return formatStat(value, this.data?.prefix || '');
              }

              if (this.data?.useCommaStat) {
                return commaSeparatedValue(value);
              }

              return value;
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
