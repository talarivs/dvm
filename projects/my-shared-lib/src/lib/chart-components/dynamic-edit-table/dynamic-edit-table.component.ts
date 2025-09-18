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
  multipleTables: { tableData: any[]; columns: string[] }[] = [];
  loading = true;
  showAddButton = false;
  shouldRender = false;

  private filterSub?: Subscription;

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) { }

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

  addRow(tableIndex: number): void {
    if (this.multipleTables[tableIndex]) {
      const table = this.multipleTables[tableIndex];
      const emptyRow = table.columns.reduce((acc, col) => ({ ...acc, [col]: '' }), {});
      const newTableData = [...table.tableData, emptyRow];
      const newTable = { ...table, tableData: newTableData };
      this.multipleTables = [
        ...this.multipleTables.slice(0, tableIndex),
        newTable,
        ...this.multipleTables.slice(tableIndex + 1),
      ];
    }
  }

  private loadAndRenderTable(filters?: any): void {
    if (!this.data?.apiUrl) return;

    this.loading = true;

    this.configService.getApi(this.data.apiUrl, filters, this.data, this.data?.method || 'post').subscribe({
      next: (res: any) => {
        const key = this.data?.key || 'data';
        const responseData = res?.[key] || res;

        this.multipleTables = [];

        const isMultiTableResponse = Array.isArray(responseData) && responseData.length > 0 && Array.isArray(responseData[0]);
        const tableDataSets = isMultiTableResponse ? responseData : [responseData];

        tableDataSets.forEach(tableDataSet => {
          if (!Array.isArray(tableDataSet)) return;

          const isHeaderOnly = tableDataSet.length > 0 && tableDataSet.every(item => {
            if (typeof item !== 'object' || item === null) return false;
            const keys = Object.keys(item);
            return keys.length === 1 && (item[keys[0]] === '' || item[keys[0]] === null);
          });

          let columns: string[] = [];
          let tableData: any[] = [];

          if (isHeaderOnly) {
            columns = tableDataSet.map(item => Object.keys(item)[0]);
            const emptyRow = columns.reduce((acc, col) => ({ ...acc, [col]: '' }), {});
            tableData = Array(3).fill(null).map(() => ({ ...emptyRow }));
          } else {
            tableData = tableDataSet;
            if (tableData.length > 0 && typeof tableData[0] === 'object' && tableData[0] !== null) {
              columns = Object.keys(tableData[0]);
            }
          }

          if (columns.length > 0 || tableData.length > 0) {
            this.multipleTables.push({ columns, tableData });
          }
        });

        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.multipleTables = [];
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
