import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { auditTime, filter, Subject, takeUntil } from 'rxjs';
import { GlobalService } from '../../shared-services/global.service';
import { DataErrorComponent } from '../../global-components/data-error/data-error.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-bubble-chart',
  imports: [DataErrorComponent, CommonModule, FormsModule],
  standalone: true,
  templateUrl: './bubble-chart.component.html',
  styleUrl: './bubble-chart.component.scss',
})
export class BubbleChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  public hasError = false;
  public errorMessage = '';
  private unSubscribe$: Subject<void> = new Subject();
  private chartData: any = null;
  filters: any;
  selectedFilter = 'all';
  constructor(
    private configService: ConfigService,
    private filterState: GlobalService
  ) { }

  private destroy$ = new Subject<void>();

  ngAfterViewInit() {
    this.filterState.filters$
      .pipe(
        // short delay to collect rapid emissions
        auditTime(1000),
        filter((filters) => filters !== null && filters !== undefined),
        takeUntil(this.destroy$)
      )
      .subscribe((filters) => {
        if (filters?.widgetId === this.data.widgetId) return;
        this.filters = filters.filter;
        this.loadAndRenderChart(filters.filter);
      });
  }

  private loadAndRenderChart(filters?: any): void {
    const chartDom = document.getElementById(this.data?.widgetId);
    if (!chartDom) return;

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }
    this.myChart.showLoading();
    // this.configService
    //   .getApi(this.data.apiUrl, this.data.functionName, filters, this.data)
    //   .pipe(takeUntil(this.unSubscribe$))
    //   .subscribe({
    //     next: (res) => {
    //       this.chartData = this.data?.responseKey
    //         ? res[this.data.responseKey]
    //         : res;
    //       // Handle empty or invalid data
    //       const isEmpty = !this.chartData || !this.chartData.length;

    //       if (isEmpty) {
    //         this.hasError = true;
    //         this.errorMessage = 'No data found for the selected filters.';
    //         this.myChart.clear();
    //       } else {
    //         this.hasError = false;
    //         this.renderChart(this.chartData);
    //       }

    //       this.myChart.hideLoading();
    //       window.addEventListener('resize', this.resizeChart);
    //     },
    //     error: (err) => {
    //       this.hasError = true;
    //       this.errorMessage = 'No Data available for the chart.';
    //       this.myChart?.clear();
    //       this.myChart.hideLoading();
    // window.addEventListener('resize', this.resizeChart);
    //     },
    //   });
    this.selectedFilter = 'all';
    this.chartData = this.filterData();
    this.renderChart();
  }

  filterData() {
    const data = [
      {
        "x": 2.21,
        "y": 0.03,
        "label": "DEFENSE V903"
      },
      {
        "x": 0.05,
        "y": 0.55,
        "label": "MARINE K19"
      },
      {
        "x": 0.11,
        "y": 16.97,
        "label": "MARINE K38"
      },
      {
        "x": 0.14,
        "y": 18.62,
        "label": "MARINE K50"
      },
      {
        "x": 0.04,
        "y": 29.93,
        "label": "MARINE QSK19"
      },
      {
        "x": 0.05,
        "y": 3.69,
        "label": "MARINE QSK38"
      },
      {
        "x": 0.06,
        "y": 7.92,
        "label": "MARINE QSK50"
      },
      {
        "x": 0.10,
        "y": -4.67,
        "label": "MARINE QSK60"
      },
      {
        "x": 0.02,
        "y": -2.67,
        "label": "MINING K19"
      },
      {
        "x": 0.65,
        "y": 5.75,
        "label": "MINING K38"
      },
      {
        "x": 0.07,
        "y": 50.26,
        "label": "MINING K50"
      },
      {
        "x": 0.15,
        "y": 10.18,
        "label": "MINING QSK19"
      },
      {
        "x": 0.55,
        "y": 0.99,
        "label": "MINING QSK23"
      },
      {
        "x": 0.30,
        "y": -0.61,
        "label": "MINING QSK38"
      },
      {
        "x": 0.70,
        "y": 3.81,
        "label": "MINING QSK50"
      },
      {
        "x": 3.01,
        "y": 1.51,
        "label": "MINING QSK60"
      },
      {
        "x": 0.95,
        "y": 15.78,
        "label": "MINING QSK78"
      },
      {
        "x": 0.81,
        "y": 46.96,
        "label": "MINING QSK95"
      },
      {
        "x": 0.28,
        "y": 17.39,
        "label": "MINING QST30"
      },
      {
        "x": 0.10,
        "y": 2.96,
        "label": "OIL & GAS 855 GAS"
      },
      {
        "x": 0.01,
        "y": 0.00,
        "label": "OIL & GAS K19"
      },
      {
        "x": 0.23,
        "y": 1.81,
        "label": "OIL & GAS K19 GAS"
      },
      {
        "x": 0.10,
        "y": 10.07,
        "label": "OIL & GAS QSK50"
      },
      {
        "x": 0.20,
        "y": 2.49,
        "label": "OIL & GAS QSK60"
      },
      {
        "x": 0.02,
        "y": -13.66,
        "label": "RAIL K19"
      },
      {
        "x": 0.05,
        "y": -28.32,
        "label": "RAIL QSK19"
      },
      {
        "x": 0.03,
        "y": -37.06,
        "label": "RAIL QSK23"
      },
      {
        "x": 0.04,
        "y": -17.08,
        "label": "RAIL QSK50"
      },
      {
        "x": 0.03,
        "y": 5.36,
        "label": "RAIL QSK60"
      },
      {
        "x": 0.69,
        "y": 89.50,
        "label": "RAIL QSK95"
      },
      {
        "x": 0.27,
        "y": 4.09,
        "label": "RAIL QST30"
      }
    ]
    return data.filter(item => {
      const emAll = this.filters.final_em.includes("All");
      const verticalAll = this.filters.cleaned_vertical.includes("All");

      let em = "";
      let vertical = "";

      const emMatch = this.filters.final_em.find((e: string) => item.label.includes(e));
      const verticalMatch = this.filters.cleaned_vertical.find((v: string) => item.label.includes(v));

      if (emMatch) em = emMatch;
      if (verticalMatch) vertical = verticalMatch;

      if (emAll && verticalAll) {
        return true;
      } else if (emAll) {
        return this.filters.cleaned_vertical.includes(vertical);
      } else if (verticalAll) {
        return this.filters.final_em.includes(em);
      } else {
        return this.filters.final_em.includes(em) && this.filters.cleaned_vertical.includes(vertical);
      }
    });
  }



  applyFilter(type: string) {
    let filteredData;
    if (type === 'lt50') {
      filteredData = this.filterData().filter(d => d.x <= 0.05);
    }
    else if (type === 'gt50') {
      filteredData = this.filterData().filter(d => d.x > 0.05);
    }
    else {
      filteredData = this.filterData()
    }
    this.chartData = filteredData;
    this.renderChart();
  }


  private renderChart(chartData?: any): void {
    const option = {
      backgroundColor: '#F3F4F6',
      grid: {
        left: '6%',
        bottom: '20%',
        top: '5%'
      },
      tooltip: {
        show: true,
        trigger: 'item',
        confine: true,
        enterable: true,
        formatter: (params: any) => {
          const id = "mini-" + Math.random().toString(36).substring(2);
          const tooltipWidth = 60;
          const tooltipHeight = 30;
          setTimeout(() => {
            this.renderMiniChart(id, params);
          }, 0);

          return `
      <div style="
        width:${tooltipWidth}vw;
        height:${tooltipHeight}vh;
      ">

        <div style="font-weight:600; margin-bottom:8px;">
          ${params.data[2]}
        </div>

        <div style="margin-bottom:10px;">
          ${this.data.xAxis}: ${params.data[0]} <br>
          ${this.data.yAxis}: ${params.data[1]}
        </div>

        <div id="${id}"
             style="width:100%; height:40%; border:1px solid #ccc; border-radius:4px;padding-top:8px">
        </div>
      </div>
    `;
        }
      },
      xAxis: {
        name: this.data.xAxis,
        type: 'value',
        nameLocation: 'middle',
        nameGap: 30,
        nameTextStyle: {
          fontWeight: 600,
          fontSize: 14,
        },
      },
      yAxis: {
        name: this.data.yAxis,
        scale: true,
        nameLocation: 'middle',
        nameGap: 50,
        nameTextStyle: {
          fontWeight: 600,
          fontSize: 14,
        },
      },
      dataZoom: [
        { type: 'inside', xAxisIndex: 0, zoomSpeed: 0.2, },
        { type: 'inside', yAxisIndex: 0, zoomSpeed: 0.2, },
      ],
      series: [
        {
          symbolSize: 10,
          data: this.chartData.map((p: any) => [p.x, p.y, p.label]), //map x, y, label
          type: 'scatter',
          label: {
            show: true,
            position: 'top',
            fontSize: 10,
            fontWeight:'bold',
            formatter: (params: any) => {
              let name = params.data[2];
              const replacements: [RegExp, string][] = [
                [/Mining/gi, 'MIN'],
                [/Marine/gi, 'MX'],
                [/QSK/gi, 'Q'],
                [/OIL & GAS/gi, 'OG'],
                [/ GAS/gi, 'G'],
                [/O&G/gi, 'OG'],
                [/Defense/gi, ''],
                [/QST/gi, 'Q'],
                [/Rail/gi, 'Rail']
              ];
              for (const [pattern, replacement] of replacements) {
                name = name.replace(pattern, replacement);
              }
              return name;
            },
          },
          itemStyle: {
            color: 'transparent',
            borderColor: '#d9291e',
            borderWidth: 2,
          },

          labelLayout: { hideOverlap: true, dy: 5 },

        },
      ],
    };

    this.myChart.setOption(option);
    setTimeout(() => this.myChart.hideLoading(), 500);
  }

  private renderMiniChart(id: any, params: any): void {
    const el = document.getElementById(id);
    if (!el) return;

    const miniChart = echarts.init(el);

    const rawdata: any = this.data.rawData;
    const label = params.data[2];
    const model = label.split(" ").pop();
    const data = rawdata.filter((item: any) => {
      const modelMatches = item.model == model;
      return modelMatches;
    });

    const createPlannedSeries = (
      metric: string,
      xAxisIndex: number,
      yAxisIndex: number,
      gridIndex: number
    ) => ({
      name: `Planned`,
      type: 'custom',
      xAxisIndex,
      yAxisIndex,
      gridIndex,
      z: 1000,
      renderItem: (params: any, api: any) => {
        const yIndex = api.value(0);
        const plannedValue = api.value(1);
        const actualValue = api.value(2);

        const coordPlanned = api.coord([plannedValue, yIndex]);

        const barWidth = 20; // Must match barWidth in actual series
        const barCenterOffset = barWidth / 2;

        const plannedLineColor = '#444343cc';

        const labelOffsetX = plannedValue > actualValue ? 5 : -25;

        return {
          type: 'group',
          children: [
            // Vertical dotted line
            {
              type: 'line',
              shape: {
                x1: coordPlanned[0],
                y1: coordPlanned[1] - barCenterOffset,
                x2: coordPlanned[0],
                y2: coordPlanned[1] + barCenterOffset,
              },
              style: {
                stroke: plannedLineColor,
                lineWidth: 2,
                lineDash: [4, 4],
              },
              z: 1000,
            },
            // Label
            {
              type: 'text',
              style: {
                text: `${plannedValue}%`,
                x: coordPlanned[0] + 5, // offset slightly to avoid overlap
                y: coordPlanned[1], // center vertically
                fill: plannedLineColor,
                font: '12px sans-serif',
                align: 'left', // ensures horizontal alignment
                verticalAlign: 'middle', // ensures vertical centering
              },
              z: 1000,
            },
          ],
        };
      },
      data: data.map((d: any, i: any) => [i, d.planned[metric], d.actual[metric]]),
      silent: true,
    });
    // Compute dynamic grid height based on number of Y-axis items
    const rowHeight = 40; // pixels per Y-axis interval (adjust as desired)
    const numRows = data.length;
    const gridHeight = numRows * rowHeight;

    // Also resize the chart container to fit (optional but recommended)
    const chartContainer = document.getElementById('chart');
    if (chartContainer) {
      chartContainer.style.height = `${gridHeight + 150}px`; // +150 for padding/titles
    }
    const option = {
      grid: [
        { left: '8%', top: 30, width: '22%', height: gridHeight }, // CT
        { left: '31%', top: 30, width: '22%', height: gridHeight }, // Sourcing
        { left: '54%', top: 30, width: '22%', height: gridHeight }, // Quality
        { left: '77%', top: 30, width: '22%', height: gridHeight }, // Mfg
      ],
      title: [
        {
          text: 'Customer Tailoring',
          left: '16%',
          top: -5,
          textAlign: 'center',
          textStyle: { fontSize: 14, fontWeight: 'bold' },
        },
        {
          text: 'Sourcing',
          left: '39%',
          top: -5,
          textAlign: 'center',
          textStyle: { fontSize: 14, fontWeight: 'bold' },
        },
        {
          text: 'Quality',
          left: '62%',
          top: -5,
          textAlign: 'center',
          textStyle: { fontSize: 14, fontWeight: 'bold' },
        },
        {
          text: 'Manufacturing',
          left: '85%',
          top: -5,
          textAlign: 'center',
          textStyle: { fontSize: 14, fontWeight: 'bold' },
        },
      ],
      xAxis: [
        {
          type: 'value',
          name: 'CT',
          gridIndex: 0,
          max: 100,
          show: false,
        },
        {
          type: 'value',
          name: 'Sourcing',
          gridIndex: 1,
          max: 100,
          show: false,
        },
        { type: 'value', name: 'Quality', gridIndex: 2, max: 100, show: false },
        { type: 'value', name: 'Mfg', gridIndex: 3, max: 100, show: false },
      ],
      yAxis: [
        {
          type: 'category',
          data: data.map((d: { model: any; }) => d.model),
          gridIndex: 0,
          show: true, // must be true for split lines
          axisTick: { show: false }, // hide ticks
          axisLabel: {
            show: true,
            fontWeight: 'bold',
            fontSize: 12,
            color: '#000',
          },
          splitLine: {
            show: true,
            lineStyle: {
              color: '#ccc',
              width: 1,
              type: 'solid',
            },
          },
        },
        {
          type: 'category',
          data: data.map((d: { model: any; }) => d.model),
          gridIndex: 1,
          show: true,
          axisLabel: { show: false },
          axisTick: { show: false },
          splitLine: {
            show: true,
            lineStyle: {
              color: '#ccc',
              width: 1,
              type: 'solid',
            },
          },
        },
        {
          type: 'category',
          data: data.map((d: { model: any; }) => d.model),
          gridIndex: 2,
          show: true,
          axisLabel: { show: false },
          axisTick: { show: false },
          splitLine: {
            show: true,
            lineStyle: {
              color: '#ccc',
              width: 1,
              type: 'solid',
            },
          },
        },
        {
          type: 'category',
          data: data.map((d: { model: any; }) => d.model),
          gridIndex: 3,
          show: true,
          axisLabel: { show: false },
          axisTick: { show: false },
          splitLine: {
            show: true,
            lineStyle: {
              color: '#ccc',
              width: 1,
              type: 'solid',
            },
          },
        },
      ],
      series: [
        {
          name: 'CT Actual',
          type: 'bar',
          data: data.map((d: { actual: { ct: any; }; }) => d.actual.ct),
          xAxisIndex: 0,
          yAxisIndex: 0,
          itemStyle: {
            color: (params: any) =>
              this.typeColors[data[params.dataIndex].type] || '#3BA272',
          },
          barWidth: 20,
          barCategoryGap: 20,
          label: {
            show: true,
            position: 'inside',
            formatter: (params: any) => `${params.value}%`,
            color: '#fff',
          },
        },
        {
          name: 'Sourcing Actual',
          type: 'bar',
          data: data.map((d: { actual: { sourcing: any; }; }) => d.actual.sourcing),
          xAxisIndex: 1,
          yAxisIndex: 1,
          itemStyle: {
            color: (params: any) =>
              this.typeColors[data[params.dataIndex].type] || '#3BA272',
          },
          barWidth: 20,
          label: {
            show: true,
            position: 'inside',
            formatter: (params: any) => `${params.value}%`,
            color: '#fff',
          },
        },
        {
          name: 'Quality Actual',
          type: 'bar',
          data: data.map((d: { actual: { quality: any; }; }) => d.actual.quality),
          xAxisIndex: 2,
          yAxisIndex: 2,
          itemStyle: {
            color: (params: any) =>
              this.typeColors[data[params.dataIndex].type] || '#3BA272',
          },
          barWidth: 20,
          label: {
            show: true,
            position: 'inside',
            formatter: (params: any) => `${params.value}%`,
            color: '#fff',
          },
        },
        {
          name: 'Mfg Actual',
          type: 'bar',
          data: data.map((d: { actual: { mfg: any; }; }) => d.actual.mfg),
          xAxisIndex: 3,
          yAxisIndex: 3,
          itemStyle: {
            color: (params: any) =>
              this.typeColors[data[params.dataIndex].type] || '#3BA272',
          },
          barWidth: 20,
          label: {
            show: true,
            position: 'inside',
            formatter: (params: any) => `${params.value}%`,
            color: '#fff',
          },
        },

        { ...createPlannedSeries('ct', 0, 0, 0) },
        { ...createPlannedSeries('sourcing', 1, 1, 1) },
        { ...createPlannedSeries('quality', 2, 2, 2) },
        { ...createPlannedSeries('mfg', 3, 3, 3) },
      ],
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any) => {
          const dataIndex = params[0].dataIndex;
          const gridIndex = params[0].axisIndex;
          const d: any = data[dataIndex];

          const metricMap = ['ct', 'sourcing', 'quality', 'mfg'];
          const metric = metricMap[gridIndex] || 'ct';

          return `
      <b>${d.model}</b><br/>
      Actual: ${d.actual[metric]}%<br/>
      Planned: ${d.planned[metric]}%
    `;
        },
      },
    };

    miniChart.setOption(option);
  }

  typeColors: Record<string, string> = {
    'Growth': '#98d34f', // Green
    'Core/Niche': '#7eccfaff', // Blue
    'Harvest/Transition': '#d6d6d6', // Orange
  };

  typeKeys(): string[] {
    return Object.keys(this.typeColors);
  }
  private addResizeListener(): void {
    window.addEventListener('resize', this.resizeChart);
  }
  private resizeChart = () => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
    this.myChart?.dispose();
    window.removeEventListener('resize', this.resizeChart);
    this.destroy$.next();
    this.destroy$.complete();
  }
}
