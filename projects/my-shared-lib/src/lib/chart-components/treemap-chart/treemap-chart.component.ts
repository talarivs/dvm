import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'app-tree-map-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './treemap-chart.component.html',
  styleUrl: './treemap-chart.component.scss'
})
export class TreemapChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;

  private myChart!: echarts.ECharts;
  private filterSub!: Subscription;

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {
    this.filterSub = this.globalFilterService.filter$.subscribe((filters) => {
      if (Object.keys(filters).length !== 0) {
        this.loadAndRenderChart(filters);
      }
    });
  }

  ngAfterViewInit(): void {
    this.loadAndRenderChart();
  }

  private loadAndRenderChart(filters?: any): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (!chartDom) return;

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }

    this.myChart.showLoading();

    this.configService.getConfig(this.data.apiUrl, {
      ...filters,
      useQueryParams: this.data?.useQueryParams || false
    }).subscribe({
      next: (res) => {
        const treeData = this.resolvePath(res, this.data.series);
        this.renderChart(treeData);
      },
      error: () => {
        this.myChart.showLoading(); // Optional: handle failure gracefully
      }
    });
  }

  private renderChart(treeData: any): void {
    const option: echarts.EChartsOption = {
      tooltip: { trigger: 'item', formatter: '{b}: {c}' },
      series: [
        {
          type: 'treemap',
          data: treeData || [],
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
    setTimeout(() => this.myChart.hideLoading(), 800);
  }

  private resolvePath(obj: any, path: string): any {
    try {
      return path.split('.').reduce((acc, part) => acc && acc[part], obj);
    } catch (e) {
      console.error('Failed to resolve path:', path);
      return [];
    }
  }

  ngOnDestroy(): void {
    this.filterSub?.unsubscribe();
    this.myChart?.dispose();
  }
}
