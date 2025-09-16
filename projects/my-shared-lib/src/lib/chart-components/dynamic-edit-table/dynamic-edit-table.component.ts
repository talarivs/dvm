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
  shouldDisplayTable = false; // New property

  private filterSub?: Subscription;

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {}

  ngOnInit(): void {
    // Subscribe to global filters
    this.filterSub = this.globalFilterService.filter$.subscribe((filters) => {
      this.checkTableVisibility(filters);
      if (this.shouldDisplayTable) {
        this.loadAndRenderTable(filters);
      } else {
        this.tableData = []; // Clear table data if not visible
        this.columns = [];
        this.loading = false;
      }
    });

    // Initial check and load (assuming globalFilterService.filter$ is a BehaviorSubject or similar)
    // If not, this initial call might not have the latest filters.
    // For now, relying on the subscription to trigger the first load.
    // If globalFilterService.filter$ is a BehaviorSubject, we can get its initial value.
    // Let's assume it's a BehaviorSubject for now.
    const initialFilters = (this.globalFilterService.filter$ as any).value; // Accessing value directly from BehaviorSubject
    this.checkTableVisibility(initialFilters);
    if (this.shouldDisplayTable) {
      this.loadAndRenderTable(initialFilters);
    }
  }

  private checkTableVisibility(filters: any): void {
    const dependentFilters = this.data?.dependsOnFilters;

    if (!dependentFilters || dependentFilters.length === 0) {
      this.shouldDisplayTable = true; // No dependencies, always visible
      return;
    }

    // Check if all dependent filters have a value
    this.shouldDisplayTable = dependentFilters.every((depKey: string) => {
      const filterValue = filters?.requestParams?.[depKey] || filters?.queryParams?.[depKey];
      return filterValue !== null && filterValue !== undefined && filterValue !== '' && (!Array.isArray(filterValue) || filterValue.length > 0);
    });
  }

  private loadAndRenderTable(filters?: any): void {
    if (!this.data?.apiUrl || !this.shouldDisplayTable) {
      this.loading = false; // Ensure loading is false if not displaying
      return;
    }

    this.loading = true;
    this.configService.getConfig(this.data.apiUrl, filters).subscribe({
      next: (res: any) => {
        const responseData = res?.data || res;
        this.tableData = Array.isArray(responseData) ? responseData : [];
        if (this.tableData.length > 0) {
          this.columns = Object.keys(this.tableData[0]);
        } else {
          this.columns = []; // Clear columns if no data
        }
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.tableData = []; // Clear table data on error
        this.columns = [];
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
