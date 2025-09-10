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

    this.configService.getApi(this.data.apiUrl, filters, this.data.functionName,this.data.attributeNames)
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

  private renderChart(rawData: any): void {
  echarts.registerTransform(ecStat.transform.clustering);

  // Extract quadrants
  const raw = this.resolvePath(rawData, this.data.series);

  const clusterCount = this.data.clusterCount || 4;
  const baseSize = this.data.symbolSize || 15;

  // Convert {name, value:[x,y,size]} → [x,y,size,name]
  const extractPoints = (arr: any[] = []) =>
    arr.map(d => [d.value[0], d.value[1], d.value[2] ?? 1, d.name]);

  const fullPoints = [
    ...extractPoints(raw?.q1),
    ...extractPoints(raw?.q2),
    ...extractPoints(raw?.q3),
    ...extractPoints(raw?.q4)
  ];

  if (fullPoints.length === 0) {
    this.hasError = true;
    this.errorMessage = 'No data available for chart.';
    this.chart.clear();
    return;
  }

  // Numeric dataset for clustering: [x,y,size]
  const numericPoints = fullPoints.map(p => [p[0], p[1], p[2]]);

  const CLUSTER_DIM = 3; // cluster index will be added at this position

  const COLOR_ALL = this.data.bubbleColors ?? [
    '#37A2DA', '#e06343', '#37a354',
    '#b55dba', '#b5bd48', '#8378EA', '#96BFFF'
  ];

  const option: echarts.EChartsOption = {
    dataset: [
      { source: fullPoints },       // with name
      { source: numericPoints },    // numeric only
      {
        source: numericPoints,
        transform: {
          type: 'ecStat:clustering',
          config: {
            clusterCount,
            outputType: 'single',
            outputClusterIndexDimension: CLUSTER_DIM
          }
        }
      }
    ],
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        const fullData = fullPoints[params.dataIndex];
        return `
          <b>${fullData[3]}</b><br/>
          X: ${fullData[0]}<br/>
          Y: ${fullData[1]}<br/>
          Size: ${fullData[2]}<br/>
          Cluster: ${params.value[CLUSTER_DIM]}
        `;
      }
    },
    visualMap: {
      type: 'piecewise',
      dimension: CLUSTER_DIM,
      pieces: Array.from({ length: clusterCount }, (_, i) => ({
        value: i,
        label: `Cluster ${i + 1}`,
        color: COLOR_ALL[i % COLOR_ALL.length]
      }))
    },
    xAxis: { ...this.data.xAxis },
    yAxis: { ...this.data.yAxis },
    grid: { left: 60, right: 20, top: 20, bottom: 40 },
    series: [
      {
        type: 'scatter',
        datasetIndex: 2, // clustered dataset
        encode: { x: 0, y: 1, tooltip: [0, 1, 2] },
        symbolSize: (val: any) => Math.sqrt(val[2]) / 2 + baseSize,
        itemStyle: {
          color: (params: any) => {
            const clusterIdx = params.value[CLUSTER_DIM];
            return COLOR_ALL[clusterIdx % COLOR_ALL.length];
          }
        },
        markArea: { silent: true, data: this.getQuadrantAreas() }
      }
    ]
  };

  this.chart.setOption(option);
}


// private renderChart(rawData: any): void {
//   // echarts.registerTransform(ecStat.transform.clustering);

//   const raw = rawData.responseData?.[0];
//   console.log(raw)
//   if (!raw) {
//     this.hasError = true;
//     this.errorMessage = 'No data available for chart.';
//     this.chart.clear();
//     return;
//   }

//   const clusterCount = this.data.clusterCount || 4;
//   console.log(clusterCount)
//   const baseSize = this.data.symbolSize || 15;
//   console.log(baseSize)

//   const extractPoints = (arr: any[] = []) =>
//     arr.map(d => [
//       d.value[0],         // x (numeric)
//       d.value[1],         // y (numeric)
//       d.value[2],         // revenue (numeric, for size)
//       d.name,             // name (string)
//       d.keyCompetitor,    // competitor (string)
//       d.segment_code      // segment (string)
//     ]);

//     console.log(extractPoints(raw.q2))
//   const
//    fullPoints = [  // Original mixed dataset for tooltips
//     ...extractPoints(raw.q1),
//     ...extractPoints(raw.q2),
//     ...extractPoints(raw.q3),
//     ...extractPoints(raw.q4)
//   ];
//   console.log(fullPoints)

//   // NEW: Numeric-only points for clustering (x, y, revenue only)
//   const numericPoints = fullPoints.map(p => [p[0], p[1], p[2]]);
//   console.log("numericPoints",numericPoints)

//   if (numericPoints.length === 0) {
//     this.chart.clear();
//     return;
//   }

//   const CLUSTER_DIM = 3;  // Cluster index added as 4th dimension (index 3) in numeric dataset

//   const COLOR_ALL = this.data.bubbleColors ?? [
//     '#37A2DA', '#e06343', '#37a354',
//     '#b55dba', '#b5bd48', '#8378EA', '#96BFFF'
//   ];

//   // Pre-compute sizes for all points (for symbolSize function)
//   const option: echarts.EChartsOption = {
//     dataset: [
//       { source: fullPoints },  // Dataset 0: Full data (for tooltips, size)
//       { source: numericPoints },  // Dataset 1: Numeric only (for clustering input)
//       {
//         source: numericPoints,  // Dataset 2: Clustered output
//         transform: {
//           type: 'ecStat:clustering',
//           config: {
//             clusterCount,
//             outputType: 'single',
//             outputClusterIndexDimension: CLUSTER_DIM  // Adds cluster as [x, y, revenue, cluster]
//           }
//         }
//       }
//     ],
//     legend: this.data.legend,
//     tooltip: {
//       trigger: 'item',
//       formatter: (params: any) => {
//         // Use full data from dataset 0, but get cluster from transformed
//         const fullData = fullPoints[params.dataIndex];
//         const clusterData = params.value;  // From clustered dataset
//         return `
//           <b>${fullData[3]}</b> (${fullData[4]})<br/>
//           Segment: ${fullData[5]}<br/>
//           X: ${fullData[0]}<br/>
//           Y: ${fullData[1]}<br/>
//           Revenue: ${fullData[2]}<br/>
//           Cluster: ${clusterData[CLUSTER_DIM]}
//         `;
//       }
//     },
//     visualMap: {
//       type: 'piecewise',
//       dimension: CLUSTER_DIM,
//       pieces: Array.from({ length: clusterCount }, (_, i) => ({
//         value: i,
//         label: `Cluster ${i + 1}`,
//         color: COLOR_ALL[i % COLOR_ALL.length]
//       }))
//     },
//     xAxis: { ...this.data.xAxis },
//     yAxis: { ...this.data.yAxis },
//     grid: { left: 60, right: 20, top: 20, bottom: 40 },
//     series: [
//       {
//         type: 'scatter',
//         // Use clustered dataset for x/y/color, but size from full data
//         datasetIndex: 2,  // Clustered numeric data
//         encode: { 
//           x: 0, 
//           y: 1, 
//           symbolSize: 2 // Map revenue (dimension 2) to symbol size
//         },
//         symbolSize: [15, 70], // Min and max size for bubbles
//         label: this.data.select?.label ?? {},
//         emphasis: this.data.emphasis ?? {},
//         // Color by cluster (visualMap handles it, but fallback)
//         itemStyle: {
//           color: (params: any) => {
//             const clusterIdx = params.value[CLUSTER_DIM];
//             return COLOR_ALL[clusterIdx % COLOR_ALL.length];
//           }
//         },
//         markArea: { silent: true, data: this.getQuadrantAreas() }
//       }
//     ]
//   };

//   this.chart.setOption(option);
// }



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
