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
    const chartDom = document.getElementById(this.data?.widgetId);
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

  // private renderChart(chartData?: { category: string[]; series: any[] }): void {
  //   const apiResponse: any = chartData;

  //   const categories = this.data.categories;

  //   const base = categories.map((cat: string) => {
  //     if (cat === 'PID') return apiResponse.base.pid;
  //     if (cat === 'Final Prices') return apiResponse.base.final_prices.current_price;
  //     return 0;
  //   });

  //   const changeOriginal = categories.map((cat: string) =>
  //     apiResponse.series?.[cat] ?? 0
  //   );

  //   const changeData = changeOriginal.map((val:any) => Math.abs(val));

  //   // Waterfall support bars
  //   const support: number[] = [];
  //   let cumulative = base[0];
  //   support[0] = 0;
  //   for (let i = 1; i < categories.length; i++) {
  //     support[i] = cumulative;
  //     cumulative += changeOriginal[i] || 0;
  //   }

  //   // DBU Cost Stack
  //   const dbuCostBase = categories.map((cat: string) =>
  //     cat === 'DBU Cost' ? apiResponse.base.dbu_prices.dbu_current_price : 0
  //   );

  //   const dbuCostInc = categories.map((cat: string) =>
  //     cat === 'DBU Cost'
  //       ? apiResponse.base.dbu_prices.dbu_proposed_price - apiResponse.base.dbu_prices.dbu_current_price
  //       : 0
  //   );

  //   // Final Prices Stack
  //   const finalPriceBase = categories.map((cat: string) =>
  //     cat === 'Final Prices' ? apiResponse.base.final_prices.current_price : 0
  //   );

  //   const finalPriceInc = categories.map((cat: string) =>
  //     cat === 'Final Prices'
  //       ? apiResponse.base.final_prices.proposed_price - apiResponse.base.final_prices.current_price
  //       : 0
  //   );

  //   const priceChangeLabel = `Price Change\n${(apiResponse.price_change * 100).toFixed(1)}%`;

  //   const dataModel = {
  //     categories,
  //     base,
  //     changeOriginal,
  //     changeData,
  //     support,
  //     dbuCostBase,
  //     dbuCostInc,
  //     finalPriceBase,
  //     finalPriceInc,
  //     priceChangeLabel,
  //   };

  //   const chartOption = {
  //     tooltip: {
  //       trigger: 'axis',
  //       axisPointer: { type: 'shadow' },
  //       formatter: (params: any[]) =>
  //         params
  //           .filter((p) => p.value !== 0)
  //           .map((p) => `${p.seriesName} - ${p.name}: ${p.value.toFixed(2)}`)
  //           .join('<br/>'),
  //     },
  //     xAxis: {
  //       type: 'category',
  //       data: dataModel.categories,
  //       axisLabel: {
  //         interval: 0,
  //         rotate: 30,
  //       },
  //     },
  //     yAxis: {
  //       type: 'value',
  //     },
  //     series: [
  //       {
  //         name: 'PID',
  //         type: 'bar',
  //         stack: null,
  //         data: dataModel.categories.map((cat:any, i:any) =>
  //           cat === 'PID' ? dataModel.base[i] : 0
  //         ),
  //         itemStyle: {
  //           color: '#4CAF50',
  //         },
  //         label: {
  //           show: true,
  //           position: 'top',
  //           formatter: (params: any) => params.value.toFixed(0),
  //         },
  //       },
  //       {
  //         name: 'DBU Cost Base',
  //         type: 'bar',
  //         stack: 'dbuStack',
  //         data: dataModel.dbuCostBase,
  //         itemStyle: {
  //           color: '#4CAF50',
  //         },
  //         label: {
  //           show: true,
  //           position: 'inside',
  //           formatter: (params: { value: number }) => params.value.toFixed(0),
  //         },
  //       },
  //       {
  //         name: 'DBU Cost Increase',
  //         type: 'bar',
  //         stack: 'dbuStack',
  //         data: dataModel.dbuCostInc,
  //         itemStyle: { color: '#2196F3' },
  //         label: {
  //           show: true,
  //           position: 'top',
  //           formatter: (params: { value: number }) => params.value.toFixed(0),
  //         },
  //       },
  //       {
  //         name: 'Final Price Base',
  //         type: 'bar',
  //         stack: 'finalStack',
  //         data: dataModel.finalPriceBase,
  //         itemStyle: {
  //           color: '#4CAF50',
  //         },
  //         label: {
  //           show: true,
  //           position: 'inside',
  //           formatter: (params: { value: number }) => params.value.toFixed(0),
  //         },
  //       },
  //       {
  //         name: 'Final Price Increase',
  //         type: 'bar',
  //         stack: 'finalStack',
  //         data: dataModel.finalPriceInc,
  //         itemStyle: { color: '#2196F3' },
  //         label: {
  //           show: true,
  //           position: 'top',
  //           formatter: (params: { value: number }) => params.value.toFixed(0),
  //         },
  //       },
  //       {
  //         name: 'DBU Total',
  //         type: 'bar',
  //         stack: null,
  //         data: dataModel.dbuCostBase.map((base:any, i:any) => base + dataModel.dbuCostInc[i]),
  //         itemStyle: { color: 'transparent' },
  //         emphasis: { disabled: true },
  //         label: {
  //           show: true,
  //           position: 'top',
  //           fontWeight: 'bold',
  //           formatter: (params: { value: number }) => params.value.toFixed(0),
  //         },
  //         z: 10,
  //       },
  //       {
  //         name: 'Final Price Total',
  //         type: 'bar',
  //         stack: null,
  //         data: dataModel.finalPriceBase.map((base:any, i:any) => base + dataModel.finalPriceInc[i]),
  //         itemStyle: { color: 'transparent' },
  //         emphasis: { disabled: true },
  //         label: {
  //           show: true,
  //           position: 'top',
  //           fontWeight: 'bold',
  //           formatter: (params: { value: number }) => params.value.toFixed(0),
  //         },
  //         z: 10,
  //       },
  //       {
  //         name: 'Support',
  //         type: 'bar',
  //         stack: 'stack',
  //         data: dataModel.support,
  //         itemStyle: { color: 'transparent' },
  //       },
  //       {
  //         name: 'Change',
  //         type: 'bar',
  //         stack: 'stack',
  //         data: dataModel.changeData,
  //         itemStyle: {
  //           color: (params: { dataIndex: number }) =>
  //             dataModel.changeOriginal[params.dataIndex] <= 0 ? '#F44336' : '#4CAF50',
  //         },
  //         label: {
  //           show: true,
  //           position: 'top',
  //           formatter: (params:any) =>
  //             dataModel.changeOriginal[params.dataIndex] < 0
  //               ? `-${params.value.toFixed(0)}`
  //               : `${params.value.toFixed(0)}`,
  //         },
  //       },
  //     ],
  //     graphic: {
  //       elements: [
  //         {
  //           type: 'text',
  //           left: '82%',
  //           top: '2%',
  //           style: {
  //             text: dataModel.priceChangeLabel,
  //             font: '14px sans-serif',
  //             fill: '#000',
  //             textAlign: 'center',
  //             backgroundColor: '#fff',
  //             borderColor: '#333',
  //             borderWidth: 1,
  //             padding: [4, 8],
  //           },
  //         },
  //       ],
  //     },
  //   };

  //   this.myChart.setOption(chartOption);
  //   setTimeout(() => {
  //     this.myChart.hideLoading();
  //   }, 1000);
  // }

  private renderChart(chartData?: { category: string[]; series: any[] }): void {
    const apiResponse: any = chartData;

    const categories = [
      'PID',
      'ACO',
      'EBU Disc',
      'CES DN',
      'CES Disc',
      'EBU + CES Imp',
      'DBU Cost',
      'DBU Mar',
      'DBU Imp',
      'Final Prices',
    ];

    // map category labels to series keys
    const labelToSeriesKey: Record<string, string> = {
      ACO: 'aco',
      'EBU Disc': 'ebu_disc',
      'CES DN': 'ces_dn',
      'CES Disc': 'ces_disc',
      'EBU + CES Imp': 'ebu_ces_imp',
      'DBU Mar': 'dbu_mar',
      'DBU Imp': 'dbu_imp',
    };

    let current = 0;
    const waterfallData: any[] = [
      ['barLabel', 'barStartValue', 'barEndValue', 'referenceDatapoint'],
    ];

    for (const cat of categories) {
      switch (cat) {
        case 'PID': {
          const pidValue = apiResponse.base.pid;
          waterfallData.push([cat, 0, pidValue, 2]);
          current = pidValue;
          break;
        }
        case 'DBU Cost': {
          const dbuBase = apiResponse.base.dbu_prices.dbu_current_price;
          const dbuDelta =
            apiResponse.base.dbu_prices.dbu_proposed_price - dbuBase;

          // stacked bars (reference base + delta)
          waterfallData.push([cat, 0, dbuBase, 2]);
          waterfallData.push([cat, dbuBase, dbuBase + dbuDelta, 1]);
          current = dbuBase + dbuDelta;
          break;
        }

        case 'Final Prices': {
          const finalBase = apiResponse.base.final_prices.current_price;
          const finalDelta =
            apiResponse.base.final_prices.proposed_price - finalBase;

          // stacked bars
          waterfallData.push(['Final Prices', 0, finalBase, 2]);
          waterfallData.push([
            'Final Prices',
            finalBase,
            finalBase + finalDelta,
            1,
          ]);
          break;
        }

        default: {
          const key = labelToSeriesKey[cat];
          const value = apiResponse.series[key] || 0;
          const next = current + value;
          waterfallData.push([cat, current, next, 0]);
          current = next;
        }
      }
    }
    const option = {
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const diff = params.data[2] - params.data[1];
          return `${params.data[0]}<br/>Value: ${diff === 0 ? 0 : diff.toLocaleString()
            }`;
        },
        backgroundColor: '#fafcfe',
      },
      dataset: {
        source: waterfallData,
      },
      xAxis: {
        type: 'category',
        axisLabel: {
          fontSize: 11,
          color: '#000',
        },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        name: 'ESP ($)',
        nameLocation: 'center',
        nameGap:50,
        splitLine: { show: true },
      },
      grid: {
        left: '3%',
        right: '3%',
        bottom: '3%',
        containLabel: true,
      },
      series: [
        {
          type: 'custom',
          renderItem: (params: any, api: any) => {
            const barName = api.value(0);
            const barStart = api.value(1);
            const barEnd = api.value(2);
            const referenceType = api.value(3);

            const startCoord = api.coord([barName, barStart]);
            const endCoord = api.coord([barName, barEnd]);
            const barWidth = 50;
            let height = startCoord[1] - endCoord[1];
            height = Math.abs(height) < 3 && height !== 0 ? 3 : height;

            const style = api.style();
            if (referenceType === 1) {
              style.fill = '#8EC7FF'; // For stacked bars (e.g., proposed price on top)
            }
            else if (referenceType === 2) {
              style.fill = '#D3D3D3'; // For stacked bars (e.g., proposed price on top)
            }
            else if (barEnd - barStart < 0) {
              style.fill = '#F44336'; // red
            } else {
              style.fill = '#009B19'; // green
            }

            const shapes = [];

            // Main bar rectangle
            shapes.push({
              type: 'rect',
              shape: {
                x: endCoord[0] - barWidth / 2,
                y: endCoord[1],
                width: barWidth,
                height,
              },
              style,
            });

            // Add proposed price label on top
            if (referenceType === 1 && (barName === 'DBU Cost' || barName === 'Final Prices')) {
              const proposedPrice = barName === 'DBU Cost'
                ? apiResponse.base.dbu_prices.dbu_proposed_price
                : apiResponse.base.final_prices.proposed_price;

              shapes.push({
                type: 'text',
                style: {
                  text: proposedPrice.toFixed(2),
                  x: endCoord[0],
                  y: endCoord[1] - 10,
                  textAlign: 'center',
                  textVerticalAlign: 'bottom',
                  fontSize: 12,
                  fontWeight: 'bold',
                  fill: '#000',
                },
              });
            }

            // Add current price label inside the base bar (only for the reference base part)
            if (referenceType === 0 && (barName === 'DBU Cost' || barName === 'Final Prices')) {
              const currentPrice = barName === 'DBU Cost'
                ? apiResponse.base.dbu_prices.dbu_current_price
                : apiResponse.base.final_prices.current_price;

              shapes.push({
                type: 'text',
                style: {
                  text: currentPrice.toFixed(2),
                  x: endCoord[0],
                  y: (endCoord[1] + startCoord[1]) / 2,
                  textAlign: 'center',
                  textVerticalAlign: 'middle',
                  fontSize: 12,
                  fontWeight: 'bold',
                  fill: '#000',
                },
              });
            }

            return {
              type: 'group',
              children: shapes,
            };
          },

          encode: {
            x: 0,
            y: [1, 2],
          },
          datasetIndex: 0,
          label: {
            show: true,
            position: 'inside',
            formatter: (params: any) => {
              const value = params.value[2] - params.value[1];
              return value.toLocaleString('en-US', {
                minimumFractionDigits: value < 100 ? 2 : 0,
                maximumFractionDigits: value < 100 ? 2 : 0,
              });
            },
            fontSize: 10,
            fontWeight: 'bold',
            color: '#000',
          },
        },
      ],
      graphic: {
        elements: [
          {
            type: 'group',
            left: '89%',
            top: 20,
            children: [
              {
                type: 'rect',
                shape: {
                  width: 100,
                  height: 50,
                  r: 8, // rounded corners
                },
                style: {
                  fill: '#eaf4ff',
                  stroke: '#999',
                  lineWidth: 1,
                  shadowBlur: 6,
                  shadowColor: 'rgba(0, 0, 0, 0.15)',
                  shadowOffsetX: 2,
                  shadowOffsetY: 2,
                },
              },
              {
                type: 'text',
                style: {
                  text: `Price Change\n${apiResponse.price_change.toFixed(1)}%`,
                  x: 50,
                  y: 25,
                  textAlign: 'center',
                  textVerticalAlign: 'middle',
                  font: 'bold 12px sans-serif',
                  fill: '#333',
                },
              },
            ],
          },
        ],
      }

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
