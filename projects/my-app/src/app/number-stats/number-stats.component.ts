import { CommonModule, NgStyle } from '@angular/common';
import { Component, Input } from '@angular/core';
import { ConfigService } from '../../../../my-shared-lib/src/lib/shared-services/config.service';

@Component({
  selector: 'app-number-stats',
  imports: [NgStyle, CommonModule],
  templateUrl: './number-stats.component.html',
  styleUrl: './number-stats.component.scss'
})
export class NumberStatsComponent {
@Input() data!:any;
stat!: string;

  constructor(private configService: ConfigService) {}
   
 ngAfterViewInit(): void {
    this.configService.getChartConfig(this.data?.apiUrl).subscribe({
      next:(value:any) => {
        this.stat = value?.data;
      },
      error:(err) => {
         
      },
    })    
  }

}
