import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-dynamic-edit-table',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './dynamic-edit-table.component.html',
  styleUrl: './dynamic-edit-table.component.scss'
})
export class DynamicEditTableComponent implements OnInit, OnDestroy {

  @Input() data: any;
  tableData: any[] = [];
  columns: string[] = [];
  loading = true;
  showAddButton = false;
  shouldRender = false;

  private filterSub?: Subscription;

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {}

  ngOnInit(): void {
    // Subscribe to global filters
    this.filterSub = this.globalFilterService.filter$.subscribe((filters) => {
      this.checkRenderCondition(filters);
      if (this.shouldRender) {
        this.loadAndRenderTable(filters);
        this.checkShowAddButton(filters);
      }
    });

    // Initial load
    const currentFilters = this.globalFilterService.getCurrentFilters();
    this.checkRenderCondition(currentFilters);
    if (this.shouldRender) {
      this.loadAndRenderTable(currentFilters);
      this.checkShowAddButton(currentFilters);
    }
  }

  private checkRenderCondition(filters: any): void {
    const condition = this.data?.renderCondition;
    if (!condition) {
      this.shouldRender = true; // Always render if no condition
      return;
    }

    if (condition.filter && condition.is) {
      const requiredValues = Array.isArray(condition.is) ? condition.is : [condition.is];
      const filterKey = condition.filter;
      const valueFromFilters = filters?.queryParams?.[filterKey] || filters?.requestParams?.[filterKey];

      if (valueFromFilters === undefined) {
        // If filter is not set, check if a default state (like 'get_record') should be rendered
        if (requiredValues.includes('get_record')) {
          this.shouldRender = true;
        } else {
          this.shouldRender = false;
        }
        return;
      }

      const currentValues = Array.isArray(valueFromFilters) ? valueFromFilters : [valueFromFilters];
      this.shouldRender = currentValues.some(v => requiredValues.includes(v));
    } else {
      // Render if condition is malformed, but log an error
      console.error("Malformed renderCondition in widget config:", this.data);
      this.shouldRender = true;
    }
  }

  private checkShowAddButton(filters: any): void {
    const condition = this.data?.addRowCondition;
    if (condition && condition.filter && condition.is) {
      const requiredValues = Array.isArray(condition.is) ? condition.is : [condition.is];

      const filterKey = condition.filter;
      const valueFromFilters = filters?.queryParams?.[filterKey] || filters?.requestParams?.[filterKey];
      const currentValues = Array.isArray(valueFromFilters) ? valueFromFilters : (valueFromFilters ? [valueFromFilters] : []);
      const match = currentValues.some(v => requiredValues.includes(v));
      this.showAddButton = match;

    } else {
      this.showAddButton = false;
    }
  }

  addRow(): void {
    const emptyRow = this.columns.reduce((acc, col) => ({ ...acc, [col]: '' }), {});
    this.tableData = [...this.tableData, emptyRow];
  }

  private loadAndRenderTable(filters?: any): void {
    if (!this.data?.apiUrl) return;

    this.loading = true;

    this.configService.getApi(this.data.apiUrl, filters, this.data, this.data?.method || 'post').subscribe({
      next: (res: any) => {
        const key = this.data?.key || 'data';
        const responseData = res?.[key] || res;

        const isHeaderOnlyResponse =
          Array.isArray(responseData) &&
          responseData.length > 0 &&
          responseData.every(item => {
            if (typeof item !== 'object' || item === null) {
              return false;
            }
            const keys = Object.keys(item);
            return keys.length === 1 && (item[keys[0]] === '' || item[keys[0]] === null);
          });

        if (isHeaderOnlyResponse) {
          this.columns = responseData.map(item => Object.keys(item)[0]);
          const emptyRow = this.columns.reduce((acc, col) => ({ ...acc, [col]: '' }), {});
          this.tableData = Array(3).fill(null).map(() => ({ ...emptyRow }));
        } else {
          this.tableData = Array.isArray(responseData) ? responseData : [];
          if (this.tableData.length > 0) {
            this.columns = Object.keys(this.tableData[0]);
          } else {
            this.columns = [];
          }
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
