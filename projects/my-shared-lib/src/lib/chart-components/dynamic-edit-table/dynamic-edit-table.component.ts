import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-dynamic-edit-table',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dynamic-edit-table.component.html',
  styleUrl: './dynamic-edit-table.component.scss'
})
export class DynamicEditTableComponent implements OnInit, OnDestroy {

  @Input() data: any;
  tableData: any[] = [];
  columns: string[] = [];
  loading = true;

  private filterSub?: Subscription;

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {}

  ngOnInit(): void {
    // Subscribe to global filters
    this.filterSub = this.globalFilterService.filter$.subscribe((filters) => {
      this.loadAndRenderTable(filters);
    });

    // Initial load
    this.loadAndRenderTable(this.globalFilterService.getCurrentFilters());
  }

  private loadAndRenderTable(filters?: any): void {
    if (!this.data?.apiUrl) return;

    this.loading = true;


    console.log("filters",filters);
    this.configService.getApi(this.data.apiUrl, filters, this.data, this.data?.method || 'post').subscribe({
      next: (res: any) => {
        // Use key from config (default to "data")
        const key = this.data?.key || 'data';
        const responseData = res?.[key] || res;

        this.tableData = Array.isArray(responseData) ? responseData : [];
        if (this.tableData.length > 0) {
          this.columns = Object.keys(this.tableData[0]); // Dynamic columns
        }
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  onCellEdit(row: any, columnKey: string, event: any): void {
    row[columnKey] = event.target.value;
  }

  ngOnDestroy(): void {
    this.filterSub?.unsubscribe();
  }
}
