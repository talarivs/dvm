import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { auditTime, filter, Subject, takeUntil } from 'rxjs';
import { GlobalService } from '../../shared-services/global.service';
import { DataErrorComponent } from "../../global-components/data-error/data-error.component";
import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-bubble-chart',
  imports: [DataErrorComponent,CommonModule],
  standalone: true,
  templateUrl: './bubble-chart.component.html',
  styleUrl: './bubble-chart.component.scss'
})
export class BubbleChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  public hasError = false;
  public errorMessage = '';
  private unSubscribe$: Subject<void> = new Subject();
  private chartData: any = null;
  constructor(
     private configService: ConfigService,
     private filterState: GlobalService,
   ) {

  }

   private destroy$ = new Subject<void>();
  
    ngAfterViewInit() {
      this.filterState.filters$
        .pipe(
          // short delay to collect rapid emissions
          auditTime(1000),
          filter((filters) => filters !== null && filters !== undefined),
          takeUntil(this.destroy$)
        )
        .subscribe(filters => {
          if (filters?.widgetId === this.data.widgetId) return;
          setTimeout(() => this.loadAndRenderChart(filters.filter), 0);
        });
    }
  

   private loadAndRenderChart(filters?: any): void {
     const chartDom = document.getElementById(this.data?.widgetId);
     if (!chartDom) return;
 
     if (!this.myChart) {
       this.myChart = echarts.init(chartDom);
     }
     this.myChart.showLoading();
     this.configService.getApi(this.data.apiUrl,this.data.functionName, filters, this.data)
       .pipe(takeUntil(this.unSubscribe$))
       .subscribe({
         next: (res) => {
           this.chartData = this.data?.responseKey ? res[0][this.data.responseKey] : res;
           // Handle empty or invalid data
           const isEmpty =
             !this.chartData ||
             !this.chartData.categories?.length;
 
 
           if (isEmpty) {
             this.hasError = true;
             this.errorMessage = 'No data found for the selected filters.';
             this.myChart.clear();
           } else {
             this.hasError = false;
             this.renderChart(this.chartData);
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

  private renderChart(chartData?: { points: any[] }): void {

    const option = {
      tooltip: {
        trigger: 'item',
        formatter: function (params: any) {
          const [gdp, lifeExp, pop, country] = params.data;
          return `
          <strong>${country}</strong><br/>
          GDP: ${gdp}<br/>
          Life Expectancy: ${lifeExp}<br/>
          Population: ${pop}
        `;
        }
      },
      xAxis: {
        scale: true,
        min: 0
      },
      yAxis: {
        scale: true,
        min: 60
      },
      series: [
        {
          type: 'scatter',
          data: chartData?.points,
          symbolSize: function (data: any[]) {
            return Math.sqrt(data[2]) / 100;
          },
          emphasis: {
            focus: 'series',
            label: {
              show: true,
              formatter: (param: any) => param.data[3],
              position: 'top'
            }
          },
          itemStyle: { color: '#5470C6' }
        }
      ]
    };

    this.myChart.setOption(option);
    setTimeout(() => {
      this.myChart.hideLoading();
    }, 1000);
  }


  private addResizeListener(): void {
    window.addEventListener('resize', this.resizeChart);
  }
  private resizeChart = () => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeChart);
    this.myChart?.dispose();
  }
}