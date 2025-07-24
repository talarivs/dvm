import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { HttpClient } from '@angular/common/http';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { DataErrorComponent } from '../../global-components/data-error/data-error.component';
import { roundToNearestInteger } from '../../utils/format.utils';
import { formatDecimalWithCommas } from '../../utils/format.utils';
import { formatStat } from '../../utils/format.utils';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-line-column-chart',
  standalone: true,
  imports: [CommonModule, DataErrorComponent],
  templateUrl: './line-column-chart.component.html',
  styleUrl: './line-column-chart.component.scss'
})
export class LineColumnChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  public hasError = false;
  public errorMessage = '';
  private unSubscribe$: Subject<void> = new Subject();

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) { }

  ngAfterViewInit(): void {
    this.globalFilterService.filter$
      .pipe(
        takeUntil(this.unSubscribe$),
      ).subscribe((filters) => this.loadAndRenderChart(filters));
  }

  private loadAndRenderChart(filters?: any): void {
    const chartDom = document.getElementById(this.data?.widgetId);
    if (!chartDom) return;

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }
    this.myChart.showLoading();

    this.configService.getConfig(this.data.apiUrl, {
      ...filters,
      useQueryParams: this.data?.useQueryParams || false
    })
    .pipe(takeUntil(this.unSubscribe$))
    .subscribe({
      next: (res) => {
        const chartData = this.data?.dataKey ? res[this.data.dataKey] : res;

        // Handle empty or invalid data
        const isEmpty =
          !chartData ||
          !this.resolvePath(chartData, this.data.xAxis)?.length;

        if (isEmpty) {
          this.hasError = true;
          this.errorMessage = 'No data found for the selected filters.';
          this.myChart.clear();
        } else {
          this.hasError = false;
          this.renderChart(chartData);
        }

        this.myChart.hideLoading();
        window.addEventListener('resize', this.resizeChart);
      },
      error: (err) => {
        this.hasError = true;
        this.errorMessage = 'No Data available for the chart.';
        this.myChart?.clear();
        this.myChart.hideLoading();
      }
    });

  }

  private renderChart(fullData: any): void {
    if (!fullData) return;

    const xAxisData = this.resolvePath(fullData, this.data.xAxis);
    const barData = this.resolvePath(fullData, this.data.barSeries) || [];
    const lineData = this.resolvePath(fullData, this.data.lineSeries) || [];

    if (!Array.isArray(barData) || !Array.isArray(lineData) || !Array.isArray(xAxisData)) {
      console.error('Invalid or missing data for chart rendering:', { xAxisData, barData, lineData });
      return;
    }

    // Compute max bar value from original data (before scaling)
    const rawBarData = barData.map((v: any) => +v);
    const maxBarValue = Math.max(...rawBarData);
    const scaledBarMax = maxBarValue / 1000;
    const rightAxisMax = scaledBarMax * 2; // double the scaled bar max

    const option: echarts.EChartsOption = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: ((params: any[]) => {
          const items = params.map(p => {
            const isPercentage = p.seriesName.includes('%');
            // Use formatStat with '%' key only if it's a percentage
            const formattedValue = isPercentage
              ? formatStat(p.value, '%')
              : formatDecimalWithCommas(p.value);

            return `${p.seriesName}: ${formattedValue}`;
          });

          return items.join('<br/>');
        }) as echarts.TooltipComponentOption['formatter']
      },
      legend: {
        data: this.data.seriesNames || []
      },
      xAxis: {
        type: 'category',
        data: xAxisData,
        splitLine: { show: false },
        axisLine: { show: true },
        axisTick: { show: true }
      },
      yAxis: [
        {
          type: 'value',
          name: this.data.yAxisNames?.[0] || 'Default Left Axis',
          position: 'left',
          splitLine: { show: false },
          axisLine: { show: true },
          axisTick: { show: true }
        },
        {
          type: 'value',
          name: this.data.yAxisNames?.[1] || 'Default Right Axis',
          position: 'right',
          min: -5,
          max: rightAxisMax,
          splitLine: { show: false },
          axisLine: { show: true },
          axisTick: { show: true },
          axisLabel: {
            formatter: (value: number) => `${Math.round(value)}`
          }
        }

      ],
      series: [
        {
          name: this.data.seriesNames?.[0] || 'Bar Series',
          type: 'bar',
          yAxisIndex: 0,
          data: barData.map((v: any) => +v),
          itemStyle: { color: this.data.barColor || '#87CEFA' },
          label: {
            show: true,
            position: 'top',
            formatter: (params: any) => `$${roundToNearestInteger(+params.value).toLocaleString()}`
          },
          barWidth: '40%'
        },
        {
          name: this.data.seriesNames?.[1] || 'Line Series',
          type: 'line',
          yAxisIndex: 1,
          data: lineData,
          symbol: 'circle',
          symbolSize: 10,
          lineStyle: {
            color: this.data.lineColor || '#004d00',
            width: 2
          },
          itemStyle: {
            color: this.data.lineColor || '#004d00'
          },
          label: {
            show: true,
            position: 'top',
            backgroundColor: '#cceeff',
            padding: [2, 4],
            borderRadius: 4,
            color: this.data.lineColor || '#004d00',
            formatter: (params: any) => {
              return formatStat(params.value, '%'); // Pass '%' in key to trigger 1 decimal + %
            }
          }
        }
      ]
    };

    this.myChart.setOption(option);
  }


  private resolvePath(obj: any, path: string): any {
    try {
      return path.split('.').reduce((acc, part) => acc && acc[part], obj);
    } catch (e) {
      console.error('Path resolution failed:', path);
      return [];
    }
  }

  private resizeChart = () => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
    this.myChart?.dispose();
    window.removeEventListener('resize', this.resizeChart);
  }
}
