import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ChartService } from '../../shared-services/chart.service';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-tree-map-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './treemap-chart.component.html',
  styleUrl: './treemap-chart.component.scss'
})
export class TreemapChartComponent implements AfterViewInit {

  @Input() data!: any;
  private myChart!: echarts.ECharts;
  private sub!: Subscription;

  constructor(private chartService: ChartService, private http: HttpClient) {}

  ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (chartDom) {
      this.myChart = echarts.init(chartDom);
      this.renderChart();
    }
  }

  private renderChart(): void {
    if (!this.data) return;

    const treeData = this.resolvePath(this.data, this.data.series); // e.g., 'data'

    const option: echarts.EChartsOption = {
      tooltip: { trigger: 'item', formatter: '{b}: {c}' },
      series: [
        {
          type: 'treemap',
          data: treeData,
          roam: false,
          nodeClick: false,
          breadcrumb: { show: false },
          label: {
            show: true,
            formatter: '{b}'
          },
          itemStyle: {
            borderColor: '#fff'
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
      console.error('Failed to resolve path:', path);
      return [];
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.myChart?.dispose();
  }
}
