import { CommonModule, NgStyle } from '@angular/common';
import { Component, Input, input, OnInit } from '@angular/core';
import { Data } from '@angular/router';
import { ChartConfigService } from '../../../../my-shared-lib/src/lib/shared-services/chart-config.service';

@Component({
  selector: 'app-number-stats',
  imports: [NgStyle, CommonModule],
  templateUrl: './number-stats.component.html',
  styleUrl: './number-stats.component.scss'
})
export class NumberStatsComponent {
@Input() data!:any;
stat!: string;

  constructor(private chartService: ChartConfigService) {}
   
 ngAfterViewInit(): void {
    this.chartService.getChartConfig(this.data?.apiUrl).subscribe({
      next:(value:any) => {
        this.stat = value?.data;
      },
      error:(err) => {
         
      },
    })    
  }

}
