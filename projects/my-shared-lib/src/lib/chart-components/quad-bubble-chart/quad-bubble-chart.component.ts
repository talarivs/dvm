import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import * as echarts from 'echarts';
import { NgxEchartsModule } from 'ngx-echarts';
import * as ecStatRaw from 'echarts-stat';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { GlobalService } from '../../shared-services/global.service';
import { Subject, takeUntil } from 'rxjs';
import { DataErrorComponent } from "../../global-components/data-error/data-error.component";

const ecStat: any = ecStatRaw;

@Component({
  selector: 'app-quad-bubble-chart',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    NgxEchartsModule,
    CommonModule,
    MatIconModule,
    MatTooltipModule,
    DataErrorComponent
  ],
  templateUrl: './quad-bubble-chart.component.html',
  styleUrl: './quad-bubble-chart.component.scss'
})
export class QuadBubbleChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private chart!: echarts.ECharts;
  public hasError = false;
  public errorMessage = '';
  private destroy$ = new Subject<void>();
  chartData: any;

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    private filterState: GlobalService
  ) {
    // react to filter changes
    this.globalFilterService.filter$
      .pipe(takeUntil(this.destroy$))
      .subscribe((filters) => {
        if (Object.keys(filters).length !== 0) {
          this.loadAndRenderChart(filters);
        }
      });
  }

  ngAfterViewInit(): void {
    this.filterState.filters$
      .pipe(takeUntil(this.destroy$))
      .subscribe((filters) => {
        setTimeout(() => this.loadAndRenderChart(filters.filter), 0);
      });
  }

  private loadAndRenderChart(filters?: any): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (!chartDom) return;

    if (!this.chart) {
      this.chart = echarts.init(chartDom);
    }

    this.chart.showLoading();

    this.configService.getApi(this.data.apiUrl, filters, this.data.functionName)
      .subscribe({
        next: (res) => {
          this.chartData = res;
          const isEmpty = !this.chartData || !Object.keys(this.chartData).length;

          if (isEmpty) {
            this.hasError = true;
            this.errorMessage = 'No data found for the selected filters.';
            this.chart.clear();
          } else {
            this.hasError = false;
            this.renderChart(this.chartData);
          }

          this.chart.hideLoading();
          this.addResizeListener();
        },
        error: () => {
          this.chart.showLoading();
          this.hasError = true;
          this.errorMessage = 'No Data available for the chart.';
          this.chart?.clear();
        },
      });
  }

//   private renderChart(rawData: any): void {
//   echarts.registerTransform(ecStat.transform.clustering);

//   const raw = this.resolvePath(rawData, this.data.series);
//   const clusterCount = this.data.clusterCount || 4;
//   const symbolSize = this.data.symbolSize || 15;

//   const points: number[][] = [
//     ...(raw?.q1 ?? []),
//     ...(raw?.q2 ?? []),
//     ...(raw?.q3 ?? []),
//     ...(raw?.q4 ?? [])
//   ];

//   const dimensionClusterIndex = 2;

//   // ✅ Use bubbleColors from JSON config, fallback to defaults
//   const COLOR_ALL = this.data.bubbleColors ?? [
//     '#37A2DA', '#e06343', '#37a354',
//     '#b55dba', '#b5bd48', '#8378EA', '#96BFFF'
//   ];

//   const option: echarts.EChartsOption = {
//     dataset: [
//       { source: points },
//       {
//         transform: {
//           type: 'ecStat:clustering',
//           config: {
//             clusterCount,
//             outputType: 'single',
//             outputClusterIndexDimension: dimensionClusterIndex
//           }
//         }
//       }
//     ],
//     tooltip: {
//       trigger: 'item',
//       formatter: (params: any) => {
//         return `
//           <b>Point</b><br/>
//           X: ${params.data[0]}<br/>
//           Y: ${params.data[1]}<br/>
//           Cluster: ${params.data[dimensionClusterIndex]}
//         `;
//       }
//     },
//     visualMap: {
//       type: 'piecewise',
//       dimension: dimensionClusterIndex,
//       selectedMode: 'multiple',
//       pieces: Array.from({ length: clusterCount }, (_, i) => ({
//         value: i,
//         label: `Cluster ${i}`,
//         color: COLOR_ALL[i % COLOR_ALL.length]   // ✅ color from config
//       }))
//     },
//     xAxis: {
//       min: this.data.xAxis?.min ?? -5,
//       max: this.data.xAxis?.max ?? 5,
//       splitLine: { show: true, lineStyle: { type: 'dotted' } }
//     },
//     yAxis: {
//       min: this.data.yAxis?.min ?? -5,
//       max: this.data.yAxis?.max ?? 5,
//       splitLine: { show: true, lineStyle: { type: 'dotted' } }
//     },
//     grid: { left: 60, right: 20, top: 20, bottom: 30 },
//     series: [
//       {
//         type: 'scatter',
//         datasetIndex: 1,
//         encode: { tooltip: [0, 1] },
//         symbolSize,
//         itemStyle: {
//           shadowBlur: this.data.bubbleStyle?.shadowBlur ?? 10,
//           shadowColor: this.data.bubbleStyle?.shadowColor ?? 'rgba(0,0,0,0.2)',
//           // ✅ each point gets its cluster color
//           color: (params: any) => {
//             const clusterIdx = params.data[dimensionClusterIndex];
//             return COLOR_ALL[clusterIdx % COLOR_ALL.length];
//           }
//         },
//         markArea: {
//           silent: true,
//           data: this.getQuadrantAreas()
//         }
//       }
//     ]
//   };

//   this.chart.setOption(option);
// }

private renderChart(rawData: any): void {
  echarts.registerTransform(ecStat.transform.clustering);

  const raw = this.resolvePath(rawData, this.data.series);
  const clusterCount = this.data.clusterCount || 4;
  const symbolSize = this.data.symbolSize || 15;

  const points: number[][] = [
    ...(raw?.q1 ?? []),
    ...(raw?.q2 ?? []),
    ...(raw?.q3 ?? []),
    ...(raw?.q4 ?? [])
  ];

  const dimensionClusterIndex = 2;

  // ✅ bubbleColors from config
  const COLOR_ALL = this.data.bubbleColors ?? [
    '#37A2DA', '#e06343', '#37a354',
    '#b55dba', '#b5bd48', '#8378EA', '#96BFFF'
  ];

  const option: echarts.EChartsOption = {
    dataset: [
      { source: points },
      {
        transform: {
          type: 'ecStat:clustering',
          config: {
            clusterCount,
            outputType: 'single',
            outputClusterIndexDimension: dimensionClusterIndex
          }
        }
      }
    ],
    legend: this.data.legend ? {
      ...this.data.legend
    } : undefined,
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        return `
          <b>Point</b><br/>
          X: ${params.data[0]}<br/>
          Y: ${params.data[1]}<br/>
          Cluster: ${params.data[dimensionClusterIndex]}
        `;
      }
    },
    visualMap: {
      type: 'piecewise',
      dimension: dimensionClusterIndex,
      selectedMode: 'multiple',
      pieces: Array.from({ length: clusterCount }, (_, i) => ({
        value: i,
        label: `Cluster ${i + 1}`,
        color: COLOR_ALL[i % COLOR_ALL.length]
      }))
    },
    xAxis: {
      ...this.data.xAxis,
      splitLine: this.data.xAxis?.splitLine ?? { show: false }
    },
    yAxis: {
      ...this.data.yAxis,
      splitLine: this.data.yAxis?.splitLine ?? { show: false }
    },
    grid: { left: 60, right: 20, top: 20, bottom: 40 },
    series: [
      {
        type: 'scatter',
        datasetIndex: 1,
        encode: { tooltip: [0, 1] },
        symbolSize,
        label: this.data.select?.label ?? {},
        itemStyle: {
          shadowBlur: this.data.bubbleStyle?.shadowBlur ?? 10,
          shadowColor: this.data.bubbleStyle?.shadowColor ?? 'rgba(0,0,0,0.2)',
          borderWidth: this.data.select?.itemStyle?.borderWidth ?? 0,
          borderColor: this.data.select?.itemStyle?.borderColor ?? 'transparent',
          color: (params: any) => {
            const clusterIdx = params.data[dimensionClusterIndex];
            const baseColor = COLOR_ALL[clusterIdx % COLOR_ALL.length];

            // ✅ gradient using config if present
            const gradient = this.data.bubbleStyle?.gradient ?? [
              { offset: 0, color: '#ffffff' },
              { offset: 0.5, color: baseColor },
              { offset: 1, color: '#000000' }
            ];

            return new echarts.graphic.RadialGradient(0.4, 0.3, 1, gradient.map((g: { offset: number; color: string }) => ({
              offset: g.offset,
              color: g.color === 'base' ? baseColor : g.color
            })));
          }
        },
        emphasis: this.data.emphasis ?? {},
        markArea: {
          silent: true,
          data: this.getQuadrantAreas()
        },
        markPoint: {
          // ✅ quadrant labels from config
          symbol: 'none',
          data: (this.data.quadrantsLabelStyle || []).map((q: any) => ({
            ...q
          }))
        }
      }
    ]
  };

  this.chart.setOption(option);
}




  private getQuadrantAreas(): any[] {
    return (this.data.quadrantBackgrounds || []).map((quad: any) => ([
      {
        name: '',
        xAxis: quad.xAxis,
        yAxis: quad.yAxis,
        itemStyle: { color: quad.color }
      },
      { xAxis: quad.x2, yAxis: quad.y2 }
    ]));
  }

  private resolvePath(obj: any, path: string): any {
    return path.split('.').reduce((o, key) => (o ? o[key] : undefined), obj);
  }

  private addResizeListener(): void {
    window.addEventListener('resize', this.resizeChart);
  }

  private resizeChart = () => {
    this.chart?.resize();
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeChart);
    this.chart?.dispose();
    this.destroy$.next();
    this.destroy$.complete();
  }
}
