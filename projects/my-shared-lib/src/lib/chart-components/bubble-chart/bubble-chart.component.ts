import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { auditTime, filter, Subject, takeUntil } from 'rxjs';
import { GlobalService } from '../../shared-services/global.service';
import { DataErrorComponent } from '../../global-components/data-error/data-error.component';
import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-bubble-chart',
  imports: [DataErrorComponent, CommonModule],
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
    this.renderChart()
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
        "x": 0.00,
        "y": 0.00,
        "label": "MARINE QSK95"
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
        "x": 0.00,
        "y": 0.00,
        "label": "OIL & GAS K38"
      },
      {
        "x": 0.00,
        "y": 0.00,
        "label": "OIL & GAS K38 GAS"
      },
      {
        "x": 0.00,
        "y": 0.00,
        "label": "OIL & GAS K50"
      },
      {
        "x": 0.00,
        "y": 0.00,
        "label": "OIL & GAS QSK19"
      },
      {
        "x": 0.00,
        "y": 0.00,
        "label": "OIL & GAS QSK23"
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
        "x": 0.00,
        "y": 0.00,
        "label": "OIL & GAS QST30"
      },
      {
        "x": 0.02,
        "y": -13.66,
        "label": "RAIL K19"
      },
      {
        "x": 0.00,
        "y": 0.00,
        "label": "RAIL K38"
      },
      {
        "x": 0.00,
        "y": 0.00,
        "label": "RAIL K50"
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
        "x": 0.00,
        "y": 0.00,
        "label": "RAIL QSK38"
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



  private renderChart(chartData?: any): void {
    this.chartData = this.filterData()
    const option = {
      grid: {
        left: '6%',
        bottom: '10%',
        top: '5%'
      },
      tooltip: {
        show: true,
        trigger: 'item',
        formatter: (params: any) => {
          const x = params.value[0];
          const y = params.value[1];
          const label = params.value[2];
          return `
          <div>
            <strong>${label || ''}</strong><br/>
            ${this.data.xAxis}: ${x}<br/>
            ${this.data.yAxis}: ${y}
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
        { type: 'inside', xAxisIndex: 0 },
        { type: 'inside', yAxisIndex: 0 },
      ],
      series: [
        {
          symbolSize: 15,
          data: this.chartData.map((p: any) => [p.x, p.y, p.label]), //map x, y, label
          type: 'scatter',
          label: {
            show: true,
            position: 'top',
            fontSize: 10,
            formatter: (params: any) => params.data[2],
          },
          itemStyle: {
            color: new echarts.graphic.RadialGradient(0.4, 0.3, 1, [
              { offset: 0, color: '#E6F0FF' },
              { offset: 0.5, color: '#0066CC' },
              { offset: 1, color: '#00264D' },
            ]),
          },
          labelLayout: { hideOverlap: true, dy: 5 },

        },
      ],
    };

    this.myChart.setOption(option);
    setTimeout(() => this.myChart.hideLoading(), 500);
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
