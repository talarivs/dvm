import { Component, Input } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'lib-waterfall-stack-chart',
  imports: [],
  templateUrl: './waterfall-stack-chart.component.html',
  styleUrl: './waterfall-stack-chart.component.scss',
})
export class WaterfallStackChartComponent {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  private subscription!: Subscription;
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
        this.renderChart(res);
        this.addResizeListener();
      },
      error: () => {
        this.myChart.showLoading();
      },
    });
  }

  private renderChart(chartData?: { category: string[]; series: any[] }): void {
    const apiResponse: any = chartData;

    const categories =this.data.categories;
    console.log(categories)
    const base = categories.map((cat:any) => {
      if (cat === 'PID') return apiResponse.base.PID;
      // REMOVE DBU Cost here, as it's handled separately in stacked bars
      if (cat === 'Final Prices')
        return apiResponse.base['Final Prices']['Current Price'];
      return 0;
    });

    // Construct changeOriginal with signs preserved
    const changeOriginal = categories.map((cat:any) => {
      if (cat in apiResponse.series) return apiResponse.series[cat];
      return 0;
    });

    // Calculate absolute values for display
    const changeData = changeOriginal.map(Math.abs);

    // Compute support for stacked waterfall
    let support: number[] = [];
    let cumulative = base[0]; // Start from PID
    support[0] = 0;

    for (let i = 1; i < categories.length; i++) {
      support[i] = cumulative;
      cumulative += changeOriginal[i] || 0;
    }

    // Final Price stack separation
    const finalPriceBase = categories.map((cat: string) =>
      cat === 'Final Prices'
        ? apiResponse.base['Final Prices']['Current Price']
        : 0
    );

    const finalPriceInc = categories.map((cat: string) =>
      cat === 'Final Prices'
        ? Math.abs(apiResponse.base['Final Prices']['Proposed Price'] -
        apiResponse.base['Final Prices']['Current Price'])
        : 0
    );

    // DBU Cost stack
    const dbuCostBase = categories.map((cat: string) =>
      cat === 'DBU Cost' ? apiResponse.base['DBU Cost'] : 0
    );
    const dbuCostInc = categories.map((cat: string) =>
      cat === 'DBU Cost'
        ?Math.abs(support[categories.indexOf('DBU Cost') + 1] -
        apiResponse.base['DBU Cost'])
        : 0
    );
    const priceChangeLabel = `Price Change\n${(
      apiResponse.priceChange * 100
    ).toFixed(1)}%`;

    const dataModel = {
      categories,
      base,
      support,
      changeOriginal,
      changeData,
      dbuCostBase,
      dbuCostInc,
      finalPriceBase,
      finalPriceInc,
      priceChangeLabel,
    };
const chartOption = {
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    formatter: (params: any[]) =>
      params
        .filter((p) => p.value !== 0)
        .map((p) => `${p.seriesName} - ${p.name}: ${p.value.toFixed(2)}`)
        .join('<br/>'),
  },
  xAxis: {
    type: 'category',
    data: dataModel.categories,
    axisLabel: {
      interval: 0,
      rotate: 30,
    },
  },
  yAxis: {
    type: 'value',
  },
  series: [
    {
      name: 'PID',
      type: 'bar',
      stack: null,
      data: dataModel.categories.map((cat: string) =>
        cat === 'PID' ? dataModel.base[dataModel.categories.indexOf(cat)] : 0
      ),
      itemStyle: {
        color: (params: any) => params.value <= 0 ? '#F44336' : '#4CAF50',
      },
      label: {
        show: true,
        position: 'top',
        formatter: (params: any) =>
          params.value !== 0 ? params.value.toFixed(2) : '',
      },
      //barWidth: '30%',
    },
    {
      name: 'DBU Cost Base',
      type: 'bar',
      stack: 'dbuStack',
      data: dataModel.dbuCostBase,
      itemStyle: {
        color: (params: any) => params.value <= 0 ? '#F44336' : '#4CAF50',
      },
      label: {
        show: true,
        position: 'inside',
        formatter: (params: { value: number }) =>
          params.value !== 0 ? params.value.toFixed(0) : '',
      },
      //barWidth: '30%',
    },
    {
      name: 'DBU Cost Increase',
      type: 'bar',
      stack: 'dbuStack',
      data: dataModel.dbuCostInc,
      itemStyle: { color: '#2196F3' }, // blue
      label: {
        show: true,
        position: 'center',
        formatter: (params: { value: number }) =>
          params.value !== 0 ? params.value.toFixed(0) : '',
      },
      // //barWidth: '30%',
    },
    {
      name: 'Final Price Base',
      type: 'bar',
      stack: 'finalStack',
      data: dataModel.finalPriceBase,
      itemStyle: {
        color: (params: any) => params.value <= 0 ? '#F44336' : '#4CAF50',
      },
      label: {
        show: true,
        position: 'inside',
        formatter: (params: { value: number }) =>
          params.value !== 0 ? params.value.toFixed(0) : '',
      },
      //barWidth: '30%',
    },
    {
      name: 'Final Price Increase',
      type: 'bar',
      stack: 'finalStack',
      data: dataModel.finalPriceInc,
      itemStyle: { color: '#2196F3' }, // blue
      label: {
        show: true,
        position: 'center',
        formatter: (params: { value: number }) =>
          params.value !== 0 ? params.value.toFixed(0) : '',
      },
      // //barWidth: '30%',
    },
    {
  name: 'DBU Total',
  type: 'bar',
  stack: null, // not part of stack
  data: dataModel.dbuCostBase.map((base: number, i: number) => {
    const inc = dataModel.dbuCostInc[i] || 0;
    return base + inc;
  }),
  itemStyle: { color: 'transparent' }, // transparent bars
  emphasis: { disabled: true }, // don't highlight
  label: {
    show: true,
    position: 'top',
    fontWeight: 'bold',
    formatter: (params: { value: number }) =>
      params.value !== 0 ? params.value.toFixed(0) : '',
  },
  z: 10 // ensure it renders above others
},
{
  name: 'Final Price Total',
  type: 'bar',
  stack: null,
  data: dataModel.finalPriceBase.map((base: number, i: number) => {
    const inc = dataModel.finalPriceInc[i] || 0;
    return base + inc;
  }),
  itemStyle: { color: 'transparent' },
  emphasis: { disabled: true },
  label: {
    show: true,
    position: 'top',
    fontWeight: 'bold',
    formatter: (params: { value: number }) =>
      params.value !== 0 ? params.value.toFixed(0) : '',
  },
  z: 10
},

    {
      name: 'Support',
      type: 'bar',
      stack: 'stack',
      data: dataModel.support,
      itemStyle: { color: 'transparent' },
      //barWidth: '30%',
    },
    {
      name: 'Change',
      type: 'bar',
      stack: 'stack',
      data: dataModel.changeData,
      itemStyle: {
        color: (params: { dataIndex: number }) =>
          dataModel.changeOriginal[params.dataIndex] <= 0
            ? '#F44336'
            : '#4CAF50',
      },
      label: {
        show: true,
        position: 'top',
        color: (params: { dataIndex: number }) =>
          dataModel.changeOriginal[params.dataIndex] <= 0
            ? '#F44336'
            : '#4CAF50',
        formatter: (params: { value: number; dataIndex: number }) =>
          dataModel.changeOriginal[params.dataIndex] <= 0
            ? `-${params.value.toFixed(0)}`
            : `${params.value.toFixed(0)}`,
      },
      // //barWidth: '30%',
    },
  ],
  graphic: {
    elements: [
      {
        type: 'text',
        left: '82%',
        top: '2%',
        style: {
          text: dataModel.priceChangeLabel,
          font: '14px sans-serif',
          fill: '#000',
          textAlign: 'center',
          backgroundColor: '#fff',
          borderColor: '#333',
          borderWidth: 1,
          padding: [4, 8],
        },
      },
    ],
  },
};


    this.myChart.setOption(chartOption);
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
