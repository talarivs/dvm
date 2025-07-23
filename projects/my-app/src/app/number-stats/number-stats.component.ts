import { CommonModule, NgStyle } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ConfigService } from '../../../../my-shared-lib/src/lib/shared-services/config.service';
import { GlobalFilterService } from '../../../../my-shared-lib/src/lib/shared-services/global-filter-service';
import { Subscription } from 'rxjs';
import { formatStat } from '../../../../my-shared-lib/src/lib/utils/format.utils';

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
  private dashboardName = '';

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    private route: ActivatedRoute
  ) {}

  ngAfterViewInit(): void {
    const rootRoute = this.route.snapshot.pathFromRoot;
    const routeWithPath = rootRoute.find(r => r.routeConfig?.path);
    this.dashboardName = routeWithPath?.routeConfig?.path || '';
    this.loadStat();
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
    const finalFilters = {
      ...filters,
      dashboardName: this.dashboardName
    };

    this.configService.getConfig(this.data?.apiUrl, finalFilters).subscribe({
      next: (res: any) => {
        const parent = this.data?.parentKey ? res[this.data?.parentKey] : res;
        const rawValue = parent?.[this.data.key];

        if (this.data?.useFormatStat) {
          this.stat = formatStat(rawValue, this.data?.key || '', this.data?.prefix || '');
        } else {
          this.stat = rawValue;
        }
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
