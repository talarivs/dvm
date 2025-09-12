import { AfterViewInit, Component, Input, OnInit } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { ConfigService } from '../../shared-services/config.service';
import { CommonModule } from '@angular/common';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { takeUntil } from 'rxjs/internal/operators/takeUntil';
import { auditTime, filter, Subject } from 'rxjs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { GlobalService } from '../../shared-services/global.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-table',
  imports: [MatTableModule, CommonModule, MatProgressSpinnerModule, MatIconModule],
  standalone: true,
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss',
})
export class TableComponent implements AfterViewInit {
  @Input() data!: any;
  displayedColumns: string[] = [];
  filters: any;
  isLoading = true;
  columnLabels: { [key: string]: string } = {};
  dataSource: any[] = [];
   private destroy$ = new Subject<void>();
  private unSubscribe$: Subject<void> = new Subject();
  @Input() set widgetId(val: string) {
    this._widgetId = val;
  }
  get widgetId(): string {
    return this._widgetId || this.data?.widgetId;
  }
  private _widgetId!: string;

  constructor(
    private configService: ConfigService,
    private globalService: GlobalService, 
    private globalFilterService: GlobalFilterService,
    private filterState: GlobalService,
  ) {}

  ngAfterViewInit() {
  this.filterState.filters$
    .pipe(
      auditTime(50), // collect rapid updates
      filter((filters) => !!filters), // ensure not null/undefined
      takeUntil(this.destroy$)
    )
    .subscribe((filters) => {
      this.filters = { ...filters.filter };
      console.log('Table got filters:', this.filters);
      this.loadAndRenderChart(this.filters);
    });
}
  private loadAndRenderChart(filters?: any): void {
    console.log('Loading table data with filters:', filters);

    this.configService
      .getConfig(this.data.apiUrl, filters, 'get', true)
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res: any) => {
          let tableData = res?.options || [];
          this.isLoading = false;
          // Compute difference if not already present
          // tableData = tableData.map((row: any) => ({
          //   ...row,
          //   difference: Number((row.proposed_option_price - row.current_option_price).toFixed(3)),
          // }));

          // Sort by difference in descending order
          // tableData.sort((a: any, b: any) => b.difference - a.difference);
          this.dataSource = tableData;

          this.displayedColumns =
            this.data?.headerColumns?.map((col: any) => col.key) || [];
          this.columnLabels = Object.fromEntries(
            this.data?.headerColumns?.map((col: any) => [col.key, col.label]) ||
              []
          );
        },
        error: (err) => {
          this.isLoading = false;
          console.error('Error loading table data', err);
        },
      });
  }
}
