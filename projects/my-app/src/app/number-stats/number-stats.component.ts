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
  ) {}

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


  loadStat(filters?: any): void {
    this.configService.getConfig(this.data?.apiUrl, filters).subscribe({
      next: (value: any) => {
        this.stat = value?.data;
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
