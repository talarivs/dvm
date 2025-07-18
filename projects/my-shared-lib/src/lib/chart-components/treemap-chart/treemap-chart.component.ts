import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { commaSeparatedValue } from '../../utils/format.utils';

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
    if (treeData && treeData.length > 0) {
      treeData.forEach((parent: any) => {
        if (parent.children && parent.children.length > 0) {
          let largestChild = parent.children[0];
          for (let i = 1; i < parent.children.length; i++) {
            if (parent.children[i].value > largestChild.value) {
              largestChild = parent.children[i];
            }
          }
          largestChild.upperLabel = parent.name;
        }
      });
    }

    const option: echarts.EChartsOption = {
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const path = params.treePathInfo;
          const parentName = path?.[1]?.name || '';
          const childName = params.name || '';
          const value = params.value ?? '';
          const formattedValue = commaSeparatedValue(value);

          return `
    <b>Segment:</b> ${parentName}<br/>
    <b>Customer Name:</b> ${childName}<br/>
    <b>Opportunity $:</b> ${formattedValue}`;
        }
      },
      series: [
        {
          type: 'treemap',
          data: treeData || [],
          roam: false,
          nodeClick: false,
          breadcrumb: { show: false },
          label: {
            show: true,
            formatter: (params: any) => {
              const { upperLabel, name } = params.data;
              if (upperLabel) {
                return `{parent|${upperLabel}}\n{child|${name}}`;
              }
              return `{child|${name}}`;
            },
            rich: {
              parent: {
                fontSize: 12,
                fontWeight: 'bold',
                align: 'left',
                verticalAlign: 'top',
                padding: [0, 0, 0, 5]
              },
              child: {
                fontSize: 10,
                align: 'left',
                verticalAlign: 'bottom',
                padding: [0, 0, 5, 5]
              }
            }
          },
          upperLabel: {
            show: false
          },
          itemStyle: {
            borderColor: '#fff'
          },
          left: 0,
          top: 0,
          right: 0,
          bottom: 0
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
