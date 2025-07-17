import { CommonModule, NgStyle } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import { ConfigService } from '../../../../my-shared-lib/src/lib/shared-services/config.service';
import { GlobalFilterService } from '../../../../my-shared-lib/src/lib/shared-services/global-filter-service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-number-stats',
  standalone: true,
  imports: [NgStyle, CommonModule],
  templateUrl: './number-stats.component.html',
  styleUrl: './number-stats.component.scss'
})
export class NumberStatsComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  stat!: string;
  private filterSub!: Subscription;

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) { }

  ngAfterViewInit(): void {
    this.loadStat(); // load initially without filters if any

    this.filterSub = this.globalFilterService.filter$.subscribe(filters => {
      if (Object.keys(filters).length !== 0) {
        this.loadStat(filters);
      }
    });
  }
  get formattedTitle(): string {
    return this.data?.title?.replace(/\n/g, '<br>') || '';
  }


  // loadStat(filters?: any): void {
  //   this.configService.getConfig(this.data?.apiUrl, filters).subscribe({
  //     next: (value: any) => {
  //       this.stat = value?.data;
  //     },
  //     error: (err) => {
  //       console.error("Error loading stat:", err);
  //     },
  //   });
  // }

  formatStat(value: any): string {
  if (value === null || value === undefined || value === '') return '-';

  const numericValue = Number(value);
  if (isNaN(numericValue)) return '-';

  const prefix = this.data?.prefix || '';
  const absValue = Math.abs(numericValue);
  let formattedValue = '';
  let suffix = '';

  if (absValue >= 1e9) {
    formattedValue = (numericValue / 1e9).toFixed(2);
    suffix = 'B';
  } else if (absValue >= 1e6) {
    formattedValue = (numericValue / 1e6).toFixed(2);
    suffix = 'M';
  } else if (absValue >= 1e3) {
    formattedValue = (numericValue / 1e3).toFixed(2);
    suffix = 'K';
  } else {
    formattedValue = numericValue.toFixed(2);
  }

  return `${prefix}${formattedValue}${suffix}`;
}






  loadStat(filters?: any): void {
    this.configService.getConfig(this.data?.apiUrl, filters).subscribe({
      next: (res: any) => {
        const parent = this.data?.parentKey ? res[this.data.parentKey] : res;
        const rawValue = parent?.[this.data.key];

        this.stat = this.formatStat(rawValue);
      },
      error: (err) => {
        console.error("Error loading stat:", err);
      },
    });
  }



  ngOnDestroy(): void {
    this.filterSub?.unsubscribe();
  }
}
