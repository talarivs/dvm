import { Component, Input } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { Subject, takeUntil } from 'rxjs';
import { DataErrorComponent } from "../../global-components/data-error/data-error.component";
import { CommonModule } from '@angular/common';
import { PopupTableComponent } from '../../global-components/popup-table/popup-table.component';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'lib-tree-chart',
  imports: [DataErrorComponent, CommonModule],
  templateUrl: './tree-chart.component.html',
  styleUrl: './tree-chart.component.scss'
})

export class TreeChartComponent {

  @Input() data!: any;
  private myChart!: echarts.ECharts;
  private unSubscribe$: Subject<void> = new Subject();
  public hasError = false;
  public errorMessage = '';
  private chartData: any = null;

  ngAfterViewInit() {
    this.loadAndRenderChart()
  }
  constructor(private configService: ConfigService,
        private dialog: MatDialog

  ) { }
  private loadAndRenderChart(filters?: any): void {
    const chartDom = document.getElementById(this.data?.widgetId);
    if (!chartDom) return;

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }
    this.myChart.showLoading();
    // this.configService.getApi(this.data.apiUrl, filters, this.data)
    this.configService.getData(this.data.apiUrl)
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res:any) => {
          this.chartData = this.data?.responseKey ? res[0][this.data.responseKey] : res;
          console.log(this.chartData)
          const isEmpty =
            !this.chartData

          if (isEmpty) {
            this.hasError = true;
            this.errorMessage = 'No data found for the selected filters.';
            this.myChart.clear();
          } else {
            this.hasError = false;
            this.renderChart();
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

private mapToEcharts(node: any, depth: number = 0, index: number = 0): any {
  const colors = ['#4d4d4d', '#bfbfbf', '#6bbf59', '#007acc', '#f5a623'];
  
  const projectCount = node.projects ?? 0;
  const amount = node.amount ? ` (${node.amount})` : '';

  return {
    name: `${node.title || ''}:\n${projectCount} Project${projectCount === 1 ? '' : 's'}${amount}`,
    itemStyle: { color: colors[depth % colors.length] },
    label: { color: '#fff' },
    children: node.children?.map((child: any, i: number) => this.mapToEcharts(child, depth + 1, i))
  };
}


private renderChart(): void {
  const option: echarts.EChartsOption = {
    tooltip: {
      trigger: 'item',
      triggerOn: 'mousemove'
    },
    series: [
      {
        type: 'tree',
        data: [this.mapToEcharts(this.chartData)],
        top: '5%',
        left: '15%',
        bottom: '5%',
        right: '30%',
        symbol: 'rect',
        symbolSize: [250, 50],
        label: {
          position: 'inside',
          verticalAlign: 'middle',
          align: 'center',
          fontSize: 14,
          lineHeight: 16
        },
        lineStyle: {
          color: '#999',
          width: 3   
        },
        expandAndCollapse: false,
        edgeShape: 'polyline',
        edgeForkPosition: '50%',
        initialTreeDepth: -1,
        animationDuration: 500,
        animationDurationUpdate: 750
      }
    ]
  };

  this.myChart.setOption(option);
  this.myChart.off('click');
  this.myChart.on('click', (params: any) => {
           this.dialog.open(PopupTableComponent, {
             maxWidth: '100vw',
             maxHeight: '100vh',
             data: {
               headers: [
                 { key: 'title', label: 'Title', width: 600 },
                 { key: 'final_em', label: 'Engine Model' },
                 { key: 'cleaned_vertical', label: 'Vertical' },
                 { key: 'savings', label: 'Savings' },
                 { key: 'total_cost', label: 'Total Cost' }
               ],
               filter: {
                //  final_em: filters?.final_em || [],
                //  new_year: filters?.new_year || [],
                //  cleaned_vertical: filters?.cleaned_vertical || [],
                //  cost_interval: [this.normalizeCostInterval(params.name)],
                //  final_phi_parameter: [yCategories[params.value[1]]]
               },
               apiUrl: this.data.tabelUrl,
               functionName: this.data.tableFunction
             },
           });
  });
}

  private resizeChart = () => {
    this.myChart?.resize();
  };

}
