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
    let config: any;
    const series = this.data.chartConfig.map((cfg: any, index: any) => {
      config = cfg;
      const name = cfg.name || `Series ${index + 1}`;
      const rawSeries = chartData[`series${index + 1}`];
      const data = Array.isArray(rawSeries)
        ? rawSeries
        : rawSeries?.value ?? [];
      switch (cfg.type) {
        case 'line':
          return {
            name,
            type: 'line',
            data,
            lineStyle: {
              color: cfg.linecolor || 'black',
              width: 2,
            },
            areaStyle: cfg.bgcolor ? { color: cfg.bgcolor } : undefined,
            symbol: 'none',
          };

        case 'bar':
          return {
            name,
            type: 'bar',
            data,
            itemStyle: {
              color: cfg.barcolor || '#888',
            },
          };

        case 'scatter':
          return {
            name,
            type: 'scatter',
            data,
            z: 10,
            symbolSize: function (data: any) {
              return data[2] || 10;
            },
            itemStyle: {
              color: cfg.scatterColor || 'gray',
              opacity: 0.8,
            },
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
        position:'right',
        formatter: (params: any) => {
          if (!config || config.tooltip !== 'custom') {
            return `${params.seriesName}<br/>${params.name}: ${params.value}`;
          }

          setTimeout(() => {
            this.renderTooltipChart(params.data); // draw mini chart inside
          }, 0);

          return `
      <div style="
        width: 420px; padding: 10px;
        font-family: Arial; font-size: 13px;
        background: white; border-radius: 8px;
      ">
        <div id="tooltip-chart" style="width: 100%; height: 180px;"></div>

        <div style="font-size: 16px; font-weight: bold">${params.data.appId || '-'}</div>
        <div style="font-size: 12px; color: #666; margin-bottom: 10px;">Application ID</div>


        <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 16px;">
          <div>${params.data.displacement || '-'}</div>
          <div style="text-align: center;">${params.data.certification || '-'
            }</div>
          <div>${params.data.volumes || '-'}</div>
          <div>${params.data.impact || '-'}</div>
        </div>

        <div style="display: flex; justify-content: space-between; font-size: 12px; color: #666;">
          <div>Displacement</div>
          <div>Certification</div>
          <div>Volumes (2024)</div>
          <div>Total Impact</div>
        </div>
      </div>
    `;
        },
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

  renderTooltipChart(data: any) {
    const container = document.getElementById('tooltip-chart');
    if (!container) return;

    // Dispose previous instance if exists
    if (echarts.getInstanceByDom(container)) {
      echarts.dispose(container);
    }

    const chart = echarts.init(container);

    const option = {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
        },
      },
      legend: {
        data: ['Min Price', 'Max Price', 'Price Change %'],
        top: 0,
      },
      xAxis: {
        type: 'category',
        data: ['ENGINE & ACCESSORY INC\n250'],
        axisLabel: {
          interval: 0,
          lineHeight: 16,
        },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Prices',
          position: 'left',
          axisLabel: {
            formatter: (v: any) => (v >= 1000 ? v / 1000 + 'K' : v),
          },
        },
        {
          type: 'value',
          name: '% Change',
          position: 'right',
          min: 0,
          max: 1.5,
          axisLabel: {
            formatter: '{value} %',
          },
        },
      ],
      series: [
        {
          name: 'Min Price',
          type: 'bar',
          data: [data.minPrice],
          barWidth: 40,
          itemStyle: {
            color: '#1E90FF',
          },
          label: {
            show: true,
            position: 'top',
            formatter: (val: any) => `${(val.value / 1000).toFixed(1)}K`,
            backgroundColor: '#ccc',
            borderRadius: 4,
            padding: [2, 6],
            fontSize: 10,
          },
        },
        {
          name: 'Max Price',
          type: 'bar',
          data: [data.maxPrice],
          barWidth: 40,
          barGap: '-1%',
          itemStyle: {
            color: '#00008B',
          },
          label: {
            show: true,
            position: 'top',
            formatter: (val: any) => `${(val.value / 1000).toFixed(1)}K`,
            backgroundColor: '#ccc',
            borderRadius: 4,
            padding: [2, 6],
            fontSize: 10,
          },
        },
        {
          name: 'Price Change %',
          type: 'scatter',
          yAxisIndex: 1,
          data: [data.priceChange],
          symbolSize: 14,
          itemStyle: {
            color: '#ff5722',
          },
          label: {
            show: true,
            formatter: '{c}%',
            position: 'top',
            backgroundColor: '#ccc',
            borderRadius: 4,
            padding: [2, 6],
            fontSize: 10,
          },
        },
      ],
    };

    chart.setOption(option);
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
