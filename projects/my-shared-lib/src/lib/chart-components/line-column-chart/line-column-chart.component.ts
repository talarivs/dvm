// 📁 line-column-chart.component.ts
import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input } from '@angular/core';
import * as echarts from 'echarts';
import { ChartService } from '../../shared-services/chart.service';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-line-column-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './line-column-chart.component.html',
  styleUrl: './line-column-chart.component.scss'
})
export class LineColumnChartComponent implements AfterViewInit {
  @Input() data!: any;
  private myChart!: echarts.ECharts;

  constructor(private chartService: ChartService, private http: HttpClient) { }

  ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (chartDom) {
      const oldInstance = echarts.getInstanceByDom(chartDom);
      if (oldInstance) {
        oldInstance.dispose();
      }
      this.myChart = echarts.init(chartDom);
      this.renderChart();
    }
  }


  private renderChart(): void {
    if (!this.data) return;

    const xAxisData = this.resolvePath(this.data, this.data.xAxis);
    const barData = this.resolvePath(this.data, this.data.barSeries);
    const lineData = this.resolvePath(this.data, this.data.lineSeries);

    const option: echarts.EChartsOption = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' }
      },
      legend: {
        data: this.data.seriesNames || []
      },
      xAxis: {
        type: 'category',
        data: xAxisData
      },
      // yAxis: this.data.yAxis || [],
      yAxis: this.data.yAxis && this.data.yAxis.length > 0
        ? this.data.yAxis
        : [
          {
            type: 'value',
            name: 'Default Left Axis',
            position: 'left'
          },
          {
            type: 'value',
            name: 'Default Right Axis',
            position: 'right'
          }
        ],
      series: [
        {
          name: this.data.seriesNames?.[0] || 'Bar Series',
          type: 'bar',
          yAxisIndex: 0,
          data: barData.map((v: any) => (v / 1000).toFixed(2)),
          itemStyle: {
            color: this.data.barColor || '#87CEFA'
          },
          label: {
            show: true,
            position: 'top',
            formatter: (params: any) => `$${(+params.value * 1000).toLocaleString()}`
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
            formatter: '{c}%'
          }
        }
      ]
    };

    this.myChart.setOption(option);
  }

  resolvePath(obj: any, path: string): any {
    try {
      return path.split('.').reduce((acc, part) => acc && acc[part], obj);
    } catch (e) {
      console.error('Path resolution failed:', path);
      return [];
    }
  }

  ngOnDestroy(): void {
    if (this.myChart) {
      this.myChart.dispose();
    }
  }

}
