import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription, combineLatest } from 'rxjs';
import { ChartService } from '../../shared-services/chart.service';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-waterfall-chart',
  imports: [],
  templateUrl: './waterfall-chart.component.html',
  styleUrl: './waterfall-chart.component.scss'
})
export class WaterfallChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;
  private subscription!: Subscription;
  private resizeHandler = () => this.myChart?.resize();

  constructor(private chartService: ChartService, private http: HttpClient) { }


  ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (!chartDom) return;

    this.myChart = echarts.init(chartDom);

    this.renderChart();
    window.addEventListener('resize', this.resizeChart);
  }

  private renderChart(): void {
    const xAxisData = this.resolvePath(this.data, this.data.xAxis);
    const seriesData = this.resolvePath(this.data, this.data.series);

    if (!xAxisData || !seriesData) {
      console.warn('Invalid xAxis or series data for waterfall chart');
      return;
    }

    const option = {
      title: {
        // text: this.data.title || ''
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: function (params: any) {
          let tar;
          if (params[1] && params[1].value !== '-') {
            tar = params[1];
          } else {
            tar = params[2];
          }
          return `${tar.name}<br/>${tar.seriesName} : ${tar.value}`;
        }
      },
      legend: {
        data: ['Expenses', 'Income']
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: xAxisData
      },
      yAxis: {
        type: 'value'
      },
      series: seriesData
    };

    this.myChart.setOption(option);
  }

  private resolvePath(obj: any, path: string): any {
    return path?.split('.').reduce((acc, key) => acc && acc[key], obj);
  }

  private resizeChart = () => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeChart);
    this.myChart?.dispose();
  }
}