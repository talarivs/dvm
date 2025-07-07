import { CommonModule } from '@angular/common';
import { AfterViewInit, ChangeDetectorRef, Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import * as echarts from 'echarts';
import { NgxEchartsModule } from 'ngx-echarts';
import { ConfigService } from '../../shared-services/config-service';
import { EChartsOption } from 'echarts';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-quad-bubble-chart',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    NgxEchartsModule,
    CommonModule,
    MatIconModule,
    MatTooltipModule,
  ],
  templateUrl: './quad-bubble-chart.component.html',
  styleUrl: './quad-bubble-chart.component.scss'
})
export class QuadBubbleChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  private myChart!: echarts.ECharts;

  ngAfterViewInit(): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (chartDom) {
      this.myChart = echarts.init(chartDom);
      this.renderChart();
      window.addEventListener('resize', this.resizeChart);
    }
  }

  private renderChart(): void {
    const config = this.data.data;
    const regions = config?.regions || [];
    const points = config?.points || [];

    const graphicRects = regions.map((region: any) => ({
      type: 'rect',
      left: `${region.x}%`,
      top: `${100 - region.y - region.height}%`,
      shape: { width: `${region.width}%`, height: `${region.height}%` },
      style: { fill: region.color, opacity: 0.4 },
      z: -1
    }));

    const graphicLabels = regions.map((region: any) => ({
      type: 'text',
      left: `${region.x + region.width - 5}%`,
      top: `${100 - region.y - 5}%`,
      style: {
        text: region.name,
        font: 'bold 14px sans-serif',
        fill: '#000'
      }
    }));

    const seriesData = points.map((point: any) => ({
      value: point.value,
      name: point.name,
      itemStyle: { color: point.color }
    }));

    const option: echarts.EChartsOption = {
      title: { text: this.data.title || '', left: 'center' },
      xAxis: {
        min: config.xAxis.min,
        max: config.xAxis.max,
        splitLine: { show: false }
      },
      yAxis: {
        min: config.yAxis.min,
        max: config.yAxis.max,
        splitLine: { show: false }
      },
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const [x, y, size] = params.data.value;
          return `${params.data.name}<br/>X: ${x}, Y: ${y}, Size: ${size}`;
        }
      },
      graphic: [...graphicRects, ...graphicLabels],
      series: [
        {
          type: 'scatter',
          data: seriesData,
          symbolSize: (data: any[]) => data[2],
          label: {
            show: true,
            formatter: (param: any) => param.data.name,
            position: 'top',
            color: '#333'
          },
          emphasis: { focus: 'series' }
        }
      ]
    };

    this.myChart.setOption(option);
  }

  private resizeChart = () => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.resizeChart);
    this.myChart?.dispose();
  }
}