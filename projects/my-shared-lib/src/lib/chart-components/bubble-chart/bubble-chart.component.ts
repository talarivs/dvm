import { AfterViewInit, Component, Input } from '@angular/core';
import * as echarts from 'echarts';
import { ChartConfigService } from '../../shared-services/chart-config.service';
@Component({
  selector: 'app-bubble-chart',
  imports: [],
  standalone: true,
  templateUrl: './bubble-chart.component.html',
  styleUrl: './bubble-chart.component.scss'
})
export class BubbleChartComponent implements AfterViewInit {
  @Input() data!: any;
  private myChart!: echarts.ECharts;

  constructor(private chartService: ChartConfigService) { }

  ngAfterViewInit(): void {
    this.chartService.getChartConfig(this.data?.apiUrl).subscribe({
      next: (value) => {
        const chartDom = document.getElementById(this.data?.widgetId);
        if (chartDom && value) {
          this.myChart = echarts.init(chartDom);
          this.myChart.showLoading();
          this.renderChart(value?.data);
          window.addEventListener('resize', this.resizeChart);

        }
      },
      error: (err) => {
        this.myChart.showLoading();
      },
    })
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


  private resizeChart = () => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeChart);
    this.myChart?.dispose();
  }
}