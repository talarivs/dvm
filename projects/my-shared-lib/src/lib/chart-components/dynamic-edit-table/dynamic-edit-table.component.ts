import { CommonModule } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { Subscription } from 'rxjs';
import { ConfirmationDialogService } from '../../shared-services/confirmation-dialog.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

@Component({
  selector: 'app-dynamic-edit-table',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './dynamic-edit-table.component.html',
  styleUrl: './dynamic-edit-table.component.scss'
})
export class DynamicEditTableComponent implements OnInit, OnDestroy {

  @Input() data: any;
  multipleTables: { tableData: any[]; columns: string[]; fileName?: string | null; isError?: boolean }[] = [];
  loading = true;
  showAddButton = false;
  shouldRender = false;
  currentFilters: any = {};
  fileName: string | null = null;
  isSubmitDisabled = true;
  isAddRecordDisabled = false;
  isTableLocked = false;

  private filterSub?: Subscription;

  get isEditable(): boolean {
    return this.data?.isEditable && !this.isTableLocked;
  }

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    private http: HttpClient,
    private dialogService: ConfirmationDialogService,
    private snackBar: MatSnackBar,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.filterSub = this.globalFilterService.filter$.subscribe((filters) => {
      const relevantFilterChanged = this.data.dependsOnFilters?.includes(filters.changedFilterKey);
      if (!relevantFilterChanged) {
        return; // Not for us, ignore it
      }

      this.currentFilters = filters;
      const params = { ...filters?.requestParams, ...filters?.queryParams };
      this.fileName = params.data_file || params.fileName || params.file || null;
      this.checkRenderCondition(filters);
      if (this.shouldRender) {
        this.loadAndRenderTable(filters);
        this.checkShowAddButton(filters);
      }
    });

    this.currentFilters = this.globalFilterService.getCurrentFilters();
    // console.log("current",this.currentFilters)
    const currentParams = { ...this.currentFilters?.requestParams, ...this.currentFilters?.queryParams };
    this.fileName = currentParams.data_file ;
    this.checkRenderCondition(this.currentFilters);
    if (this.shouldRender) {
      this.loadAndRenderTable(this.currentFilters);
      this.checkShowAddButton(this.currentFilters);
    }
  }

  private checkRenderCondition(filters: any): void {
    const condition = this.data?.renderCondition;
    if (!condition) {
      this.shouldRender = true;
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
      console.error("Malformed renderCondition:", this.data);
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
      this.showAddButton = currentValues.some(v => requiredValues.includes(v));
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

  private formatFileName(name: string | null): string {
    if (!name) {
      return '';
    }
    const lastDotIndex = name.lastIndexOf('.');
    const baseName = lastDotIndex > 0 ? name.substring(0, lastDotIndex) : name;
    return baseName.replace(/_([a-z])/g, (g) => g[1].toUpperCase());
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
        const fileNames = this.fileName ? (Array.isArray(this.fileName) ? this.fileName : [this.fileName]) : [];

        tableDataSets.forEach((tableDataSet, index) => {
          const formattedFileName = this.formatFileName(fileNames[index] || null);

          const isErrorObjectInArray = Array.isArray(tableDataSet) &&
                                     tableDataSet.length === 1 &&
                                     typeof tableDataSet[0] === 'object' &&
                                     tableDataSet[0] !== null &&
                                     'error' in tableDataSet[0];

          if (isErrorObjectInArray) {
            this.multipleTables.push({
              columns: ['Error'],
              tableData: [{ Error: tableDataSet[0].error }],
              fileName: formattedFileName,
              isError: true
            });
          } else if (Array.isArray(tableDataSet)) {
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
              tableData = Array(1).fill(null).map(() => ({ ...emptyRow }));
            } else {
              tableData = tableDataSet;
              if (tableData.length > 0 && typeof tableData[0] === 'object' && tableData[0] !== null) {
                columns = Object.keys(tableData[0]);
              }
            }

            if (columns.length > 0 || tableData.length > 0) {
              this.multipleTables.push({
                columns,
                tableData,
                fileName: formattedFileName,
                isError: false
              });
            }
          }
        });
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.multipleTables = [];
        const errorMessage = (err.error && typeof err.error === 'string')
              ? err.error
              : (err.error?.message || err.message || 'An unknown error occurred.');
        this.snackBar.open(errorMessage, 'Close', {
            duration: 5000,
            horizontalPosition: 'right',
            verticalPosition: 'bottom',
            panelClass: ['error-snackbar']
        });
      }
    });
  }

  onCellEdit(row: any, columnKey: string, event: any): void {
    row[columnKey] = event.target.value;
  }

  isActionVisible(action: any): boolean {
    const condition = action.showOn;
    if (!condition || !condition.filter || !condition.is) {
      return true;
    }
    const requiredValues = Array.isArray(condition.is) ? condition.is : [condition.is];
    const filterKey = condition.filter;
    const valueFromFilters = this.currentFilters?.queryParams?.[filterKey] || this.currentFilters?.requestParams?.[filterKey];
    if (valueFromFilters === undefined) {
      return false;
    }
    const currentValues = Array.isArray(valueFromFilters) ? valueFromFilters : [valueFromFilters];
    return currentValues.some(v => requiredValues.includes(v));
  }

  handleAction(action: any): void {
    const performAction = () => {
      if (action.label === 'Add Record') {
        const areTablesEmpty = this.multipleTables.every(table =>
          !table.tableData ||
          table.tableData.length === 0 ||
          table.tableData.every(row =>
            table.columns.every(col => !row[col] || String(row[col]).trim() === '')
          )
        );

        if (areTablesEmpty) {
          this.snackBar.open('Please add records to add them', 'Close', {
            duration: 3000,
            horizontalPosition: 'right',
            verticalPosition: 'bottom',
            panelClass: ['info-snackbar']
          });
          return;
        }
      }

      if (action.apiUrl) {
        let payload;
        let options: any = {};

        if (action.label === 'Cancel' || action.label === 'Submit') {
        // No payload
          // No query params, so options remains {}
        // } else if (action.label === 'Submit') {
          payload = {};
          const queryParams = this.currentFilters.queryParams;
          if (queryParams) {
            options.params = new HttpParams({ fromObject: queryParams });
          }
        } else { // Default case for 'Add Record' and others
          payload = this.multipleTables;
          if (action.label === 'Add Record') { // This can be more generic if needed
             const queryParams = this.currentFilters.queryParams;
             if (queryParams) {
               options.params = new HttpParams({ fromObject: queryParams });
             }
          }
        }

        options.responseType = 'text';

        // console.log(`Performing action: ${action.label}, sending data to ${action.apiUrl}`, payload);
        this.http.post(action.apiUrl, payload, options).subscribe({
          next: (res: any) => {
            console.log('Action successful', res);
            if (action.label === 'Submit') {
              this.snackBar.open('workflow submitted successfully, you can refresh the status to see its status', 'Close', {
                duration: 10000,
                horizontalPosition: 'right',
                verticalPosition: 'bottom',
                panelClass: ['success-snackbar']
              });
              this.router.navigate(['/get-status']);
              this.multipleTables = this.multipleTables.map(table => ({
                ...table,
                tableData: []
              }));
              this.isSubmitDisabled = true;
              this.isAddRecordDisabled = false;
              this.isTableLocked = false;
            } else {
              const successMessage = (res && typeof res === 'string') ? res : (res?.message || 'Action successful!');
              this.snackBar.open(successMessage, 'Close', {
                duration: 3000,
                horizontalPosition: 'right',
                verticalPosition: 'bottom',
                panelClass: ['success-snackbar']
              });

              if (action.label === 'Add Record') {
                this.isSubmitDisabled = false;
                this.isAddRecordDisabled = true;
                this.isTableLocked = true;
              } else if (action.label === 'Cancel') {
                this.multipleTables = [];
                this.isSubmitDisabled = true;
                this.isAddRecordDisabled = false;
                this.isTableLocked = false;
                this.globalFilterService.clearAllFilters();
              }
            }
          },
          error: (err) => {
            console.error('Action failed', err);
            const errorMessage = (err.error && typeof err.error === 'string')
              ? err.error
              : (err.error?.message || err.message || 'An unknown error occurred.');
            this.snackBar.open(errorMessage, 'Close', {
              duration: 5000,
              horizontalPosition: 'right',
              verticalPosition: 'bottom',
              panelClass: ['error-snackbar']
            });
          }
        });
      } else if (action.label === 'Cancel') {
        // This block now only handles Cancel actions WITHOUT an apiUrl.
        console.log('Cancel action clicked (no API)');
        this.multipleTables = [];
        this.isSubmitDisabled = true;
        this.isAddRecordDisabled = false;
        this.isTableLocked = false;
        this.globalFilterService.clearAllFilters();
      }
    };

    if (action.confirmation) {
      this.dialogService.open(action.confirmation).subscribe(confirmed => {
        if (confirmed) {
          performAction();
        } else {
          console.log('Action was cancelled by user.');
        }
      });
    } else {
      performAction();
    }
  }

  refreshTable(): void {
    this.loadAndRenderTable(this.currentFilters);
  }

  ngOnDestroy(): void {
    this.filterSub?.unsubscribe();
  }
}