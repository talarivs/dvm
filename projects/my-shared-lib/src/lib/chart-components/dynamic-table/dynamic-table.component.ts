import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { SelectionModel } from '@angular/cdk/collections';
import { auditTime, filter, Observable, Subject, takeUntil } from 'rxjs';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalService } from '../../shared-services/global.service';
import { ColumnMode, NgxDatatableModule } from '@swimlane/ngx-datatable';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatRadioModule } from '@angular/material/radio';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FileUploadDialogComponent } from '../../global-components/file-upload-dialog/file-upload-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { KeycloakService } from 'keycloak-angular';
import { MtxTooltipModule } from '@ng-matero/extensions/tooltip';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { ConfigService as AppConfigService } from '../../../../../my-app/src/app/product-health/services/config.service';

@Component({
  selector: 'lib-dynamic-table',
  imports: [
    CommonModule,
    MatTableModule,
    MatInputModule,
    FormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIconModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatProgressSpinnerModule,
    NgxDatatableModule,
    MatTooltipModule,
    MatRadioModule,
    MtxTooltipModule,
    MatMenuModule,
  ],
  templateUrl: './dynamic-table.component.html',
  styleUrl: './dynamic-table.component.scss',
})
export class DynamicTableComponent {
  @Input() rows: any[] = [];
  @Input() isEditMode = false;
  @Input() data!: any;
  selectedFilters: any = []; // default
  @Output() rowsSelected = new EventEmitter<any[]>();
  columnMode: ColumnMode = ColumnMode.force;
  Number = Number;
  // (legacy) selection model — kept to avoid breaking other code
  selection = new SelectionModel<any>(true, []);

  // our own selection tracking for header/row checkboxes
  selectedRows: any[] = [];
  selectAllChecked = false;

  private destroy$ = new Subject<void>();
  public hasError = false;
  public errorMessage = '';
  filters: any;
  totalBudget = 0;
  isLoading = true;
  fullData: any;
  selectedFiles: File[] = [];
  note: string = '';
  changed = false;
  originalRows: any[] = [];
  showInvalidOnly = false;
  columnFilters: any = {};
  email: string = '';
  constructor(
    private configService: ConfigService,
    private appConfigService: AppConfigService,
    private filterState: GlobalService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private keycloakService: KeycloakService,
    private cdr: ChangeDetectorRef
  ) { }

  ngAfterViewInit() {
    this.filterState.filters$
      .pipe(
        // short delay to collect rapid emissions
        auditTime(1000),
        filter((filters) => filters !== null && filters !== undefined),
        takeUntil(this.destroy$)
      )
      .subscribe((filters) => {
        this.filters = { ...filters.filter };
        this.columnFilters = {};
        this.uniqueValuesCache = {};
        this.loadAndRenderChart(filters.filter);
      });
  }

  ngOnInit() {
    this.checkEditRoleAccess();
  }

  checkEditRoleAccess() {
    this.email =
      this.keycloakService.getKeycloakInstance().idTokenParsed?.['email'];
    this.configService.getRole(this.email).subscribe((role: any) => {
      if (this.data.editRoles?.includes(role) && this.data.editMode) {
        this.data.editMode = true;
      } else {
        this.data.editMode = false;
      }
    });
  }

  /** Safely parse numbers like "5,200", "$1,234.50", "(1,000)", etc. */
  private parseNumeric(value: any): number {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'number') return value;

    let s = String(value).trim();
    if (!s) return 0;

    // Handle accounting negatives like "(1,234.56)"
    const isParenNegative = s.startsWith('(') && s.endsWith(')');

    // Remove commas, currency, and any non digit/.- characters (keep minus & dot)
    s = s.replace(/,/g, '');
    s = s.replace(/[^\d.-]/g, '');

    let n = parseFloat(s);
    if (isNaN(n)) n = 0;

    return isParenNegative ? -Math.abs(n) : n;
  }

  // Toggle one row
  toggleRow(row: any) {
    const idx = this.selectedRows.indexOf(row);
    if (idx >= 0) {
      this.selectedRows.splice(idx, 1); // unselect
    } else {
      this.selectedRows.push(row); // select
    }
    // keep header checkbox in sync
    this.selectAllChecked =
      this.rows?.length > 0 && this.selectedRows.length === this.rows.length;
    // recompute total
    this.updateTotalBudget();
    // emit
    this.rowsSelected.emit(this.selectedRows);
  }

  // Check if a row is selected
  isSelected(row: any): boolean {
    return this.selectedRows.indexOf(row) >= 0;
  }

  // Select/unselect all rows
  toggleSelectAll(checked: boolean) {
    this.selectAllChecked = checked;
    if (checked) {
      this.selectedRows = [...this.rows];
    } else {
      this.selectedRows = [];
    }
    this.updateTotalBudget();
    this.rowsSelected.emit(this.selectedRows);
  }

  // For indeterminate UI if you later switch header binding to [indeterminate]
  isAllSelected(): boolean {
    return (
      this.rows?.length > 0 && this.selectedRows.length === this.rows.length
    );
  }
  isIndeterminate(): boolean {
    return this.selectedRows.length > 0 && !this.isAllSelected();
  }

  NotInM: boolean = false;

  private loadAndRenderChart(filters?: any): void {
    this.isLoading = true;
    if (this.data.multiHeader) {
      this.configService.getConfigData(this.data.headerUrl).subscribe({
        next: (res: any) => {
          const filterKey = filters.source[0].toLowerCase();
          if (res[filterKey]) {
            this.data.attributeNames = res[filterKey].attributes || [];
            this.data.headers = res[filterKey].headers || [];

            // Set `NotInM` to true if any column name starts with "Investment Estimate" or "Investment Split"
            this.NotInM = this.data.headers.some(
              (col: any) =>
                col.name?.startsWith('Investment Estimate') ||
                col.name?.startsWith('Investment Split')
            );

            // Merge additional filters and load rows
            this.filters = {
              ...this.filters,
              ...this.data.additionalFilters.reduce(
                (acc: any, obj: any) => ({ ...acc, ...obj }),
                {}
              ),
            };
            this.getRows();
          } else {
            this.data.attributeNames = [];
            this.data.headers = [];
            this.NotInM = false;
          }
        },
        error: () => {
          this.NotInM = false;
          this.isLoading = false;
        },
      });
    } else {
      this.getRows();
      this.NotInM = false;
    }
  }

  /** Recalculate total budget from selected rows' total_cost (robust to strings with commas) */
  private updateTotalBudget() {
    this.totalBudget = this.selectedRows.reduce((sum, row) => {
      if (this.NotInM) {
        const cost1 = this.parseNumeric(row?.investment_testing);
        const cost2 = this.parseNumeric(row?.investment_estimate);

        if (cost2 === 0) {
          const finalCost = cost1;
          return sum + finalCost;
        } else {
          const finalCost = cost2;
          return sum + finalCost;
        }
      } else {
        const cost = this.parseNumeric(row?.total_cost);
        // If NotInM is true, use the cost as-is; otherwise, divide by 1 million
        const finalCost = cost / 1_000_000;
        // Return the sum
        return sum + finalCost;
      }
      // this.totalBudget = parseFloat(this.totalBudget.toFixed(1));
    }, 0);

    // Format the total budget with 1 decimal place
    this.totalBudget = parseFloat(this.totalBudget.toFixed(1));
  }

  availableBudget: any;

  @ViewChild('table') table: any;

  onBudgetInput(event: Event) {
    const input = event.target as HTMLInputElement;
    const value = input.value;

    this.availableBudget = value;
    // Force table refresh
    if (this.table) {
      this.table.recalculate();
      this.table.bodyComponent.updateRows();
    }
    this.computeHighlightIndex();
    this.cdr.detectChanges();
  }

  highlightIndex = -1;
  indexMap = new Map<string, number>();

  computeHighlightIndex() {
    if (
      this.availableBudget == null ||
      !this.data.highlightKey ||
      !this.rows?.length
    ) {
      this.highlightIndex = -1;
      this.indexMap.clear();
      return;
    }

    // Sort rows by final_score descending
    this.rows.sort((a, b) => {
      const scoreA = parseFloat(a.final_score);
      const scoreB = parseFloat(b.final_score);
      if (isNaN(scoreA)) return 1;
      if (isNaN(scoreB)) return -1;
      return scoreB - scoreA;
    });

    let total = 0;
    let lastIndex = -1;

    for (let i = 0; i < this.rows.length; i++) {
      const rawValue = this.rows[i][this.data.highlightKey];
      if (rawValue == null || isNaN(rawValue)) continue;

      const value = parseFloat(Number(rawValue).toFixed(2));
      if (isNaN(value)) continue;
      const newTotal = total + value;
      if (newTotal > this.availableBudget) {
        break;
      }

      total = newTotal;
      lastIndex = i;
    }

    this.highlightIndex = lastIndex;

    // Build fast lookup map: uuid -> rowIndex
    this.indexMap.clear();
    this.rows.forEach((row, i) => {
      this.indexMap.set(row.uuid, i);
    });

    // Force table refresh if needed
    this.rows = [...this.rows];
  }

  // Called by ngx-datatable for each row
  getRowClass = (row: any) => {
    if (this.highlightIndex === -1 || !row?.uuid) return '';

    const index = this.indexMap.get(row.uuid);
    if (index === undefined) return '';

    return index <= this.highlightIndex ? 'highlight-row' : '';
  };

  getRows() {
    this.data.costFilter = this.data.costFilter ? this.selectedFilters : null;
    this.configService
      .fetchData(this.data.apiUrl, this.data.functionName, this.filters, this.data)
      .subscribe({
        next: (res) => {
          this.rows = this.data.respKey
            ? res?.responseList?.[0]?.responseData?.[0]
              ? res?.responseList?.[0]?.responseData?.[0]?.[this.data.respKey]
              : res?.responseList?.[0]?.[this.data.respKey]
              ?? res?.[this.data.respKey]
              ?? []
            : res ?? [];
          
          this.rows = this.rows.map((r: any) => {
            // make a shallow copy
            const updatedRow = { ...r, row_status: 'unchanged' };

            // normalize all multi-select columns
            this.data.headers.forEach((col: any) => {
              if (col.isMultiSelect) {
                const val = updatedRow[col.prop];

                if (Array.isArray(val)) {
                  // already an array — do nothing
                  return;
                } else if (typeof val === 'string') {
                  updatedRow[col.prop] = val ? [val] : [];
                } else {
                  // for null, undefined, or other invalid types
                  updatedRow[col.prop] = [];
                }
              }
            });

            return updatedRow;
          });

          this.originalRows = [...this.rows];
          // reset selection + totals whenever data reloads
          this.selectedRows = [];
          this.selectAllChecked = false;
          this.totalBudget = 0;

          this.fullData =
            res?.responseList?.[0]?.responseData?.[0] ?? [];
          const isEmpty = !this.rows || !this.rows?.length;
          this.isLoading = false;
          if (isEmpty) {
            this.hasError = true;
            this.errorMessage = 'No data found for the selected filters.';
          } else {
            this.hasError = false;
          }
          this.computeHighlightIndex();
          this.applyFilters();
        },
        error: () => {
          this.hasError = true;
          this.isLoading = false;
          this.errorMessage = 'No Data available for the table.';
        },
      });
  }

  enterEdit() {
    this.isEditMode = true;
    this.selection.clear();
    this.selectedRows = [];
    this.selectAllChecked = false;
    this.totalBudget = 0;
    // this.clearAllFilters();
  }

  exitEdit() {
    this.isEditMode = false;
    this.selection.clear();
    this.selectedRows = [];
    this.selectAllChecked = false;
    this.totalBudget = 0;
    this.loadAndRenderChart(this.filters);
    // this.clearAllFilters();
  }

  get displayedColumns(): string[] {
    const cols = [
      'sno',
      ...this.data.headers
        .filter((col: any) => !(col.showOnEdit && !this.isEditMode))
        .map((col: any) => col.prop),
    ];

    if (this.isEditMode) {
      cols.push('delete'); // only in edit mode
    }
    return cols;
  }

  onCellValueChange(rowIndex: number, prop: string, type: string, value: any) {
    let parsedValue: any = value;
    if (type === 'number') {
      parsedValue = value === '' || isNaN(+value) ? 0 : +value;
    }
    this.updateCell(rowIndex, prop, parsedValue);
  }

  onSelectChange(
    event: any,
    rowIndex: number,
    prop: string,
    column: any
  ): void {
    if (column.isMultiSelect) {
      this.rows[rowIndex][prop] = Array.isArray(event) ? event : [event];
    } else {
      this.rows[rowIndex][prop] = event;
    }

    this.updateCell(rowIndex, prop, this.rows[rowIndex][prop]);
  }

  updateCell(rowIndex: number, prop: string, value: any) {
    this.rows[rowIndex][prop] = value;
    if (this.rows[rowIndex].row_status !== 'new') {
      this.rows[rowIndex].row_status = 'edited';
    }
    // Auto-update total investment if relevant fields are updated
    if (
      ['investment_parts', 'investment_people', 'investment_testing'].includes(
        prop
      )
    ) {
      const row = this.rows[rowIndex];
      const parts = row['investment_parts'] || 0;
      const people = row['investment_people'] || 0;
      const testing = row['investment_testing'] || 0;
      row['investment_estimate'] = parts + people + testing;
    }
    if (
      [
        'investment_year_26',
        'investment_year_27',
        'investment_year_28',
        'investment_year_29',
        'investment_year_30',
      ].includes(prop)
    ) {
      const row = this.rows[rowIndex];
      const x1 = row['investment_year_26'] || 0;
      const x2 = row['investment_year_27'] || 0;
      const x3 = row['investment_year_28'] || 0;
      const x4 = row['investment_year_29'] || 0;
      const x5 = row['investment_year_30'] || 0;
      row['investment_estimate'] = x1 + x2 + x3 + x4 + x5;
    }
    this.note = 'Record is not saved until save button is clicked';
    this.changed = true;
  }

  deleteRow(index: number) {
    this.rows[index].is_deleted = true;
    this.rows = [...this.rows];
    this.rows[index].row_status = 'deleted';
    this.note = 'Record is not saved until save button is clicked';
    this.changed = true;
  }

  addRow() {
    const newRow: any = {};
    this.data.headers.forEach((col: any) => {
      if (col.prop !== 'delete') {
        if (col.type === 'number') {
          newRow[col.prop] = 0;
        } else if (col.type === 'dropdown') {
          //  set default selected value
          newRow[col.prop] = col.selected ?? '';
        } else if (col.type === 'date') {
          newRow[col.prop] = null;
        } else {
          newRow[col.prop] = '';
        }
      }
    });
    newRow['row_status'] = 'new';
    this.rows = [...this.rows, newRow];
    this.note = 'Record is not saved until save button is clicked';
    this.changed = true;
  }

  onDateChange(rowIndex: number, prop: string, date: Date | null) {
    this.rows[rowIndex][prop] = date; // keep as Date object
  }

  selectFilter(filter: string, checked: boolean) {
    if (checked) {
      // Add filter if not already present
      if (!this.selectedFilters.includes(filter)) {
        this.selectedFilters.push(filter);
      }
    } else {
      // Remove unchecked filter
      this.selectedFilters = this.selectedFilters.filter(
        (f: any) => f !== filter
      );
    }

    // Reload your chart with the updated active filters
    this.loadAndRenderChart({
      ...this.filters,
      activeFilters: [...this.selectedFilters], // spread to avoid mutation
    });
  }

  save() {
    this.isLoading = true;

    const source = this.filters?.source?.[0]?.toLowerCase() || '';

    let changedRows = this.rows.filter(
      (row: any) =>
        row.row_status === 'edited' ||
        row.row_status === 'new' ||
        row.row_status === 'deleted'
    );

    if (!changedRows || changedRows.length === 0) {
      this.snackBar.open('No changes to save.', 'Close', {
        duration: 3000,
        horizontalPosition: 'right',
        verticalPosition: 'top',
      });
      this.isLoading = false; // Also stop isLoading here
      return;
    }

    if (
      source === 'vpcr' &&
      this.data.functionName !== 'simulationReadService'
    ) {
      const invalidRows = changedRows.filter(
        (row: any) =>
          !row.is_deleted &&
          !row['vpcr_type'] &&
          (!row['title'] || row['title'].trim() === '') &&
          !row['phi_parameter_impacted']
      );
      if (invalidRows.length > 0) {
        this.isLoading = false;
        this.snackBar.open(
          'Please fill in all mandatory fields marked with **',
          'Close',
          {
            duration: 5000,
            horizontalPosition: 'right',
            verticalPosition: 'top',
            panelClass: ['snackbar-error'],
          }
        );
        return;
      }
    }

    // Remove row_status field before sending
    changedRows = changedRows.map(({ row_status, ...rest }) => ({
      ...rest
    }));

    this.configService
      .saveData(changedRows, this.filters?.source?.[0], this.data, this.email)
      .subscribe({
        next: () => {
          this.snackBar.open('Records updated successfully!', 'Close', {
            duration: 5000,
            horizontalPosition: 'right',
            verticalPosition: 'top',
            panelClass: ['snackbar-success'],
          });
          this.changed = false;
          this.note='';
          this.getRows();
        },
        error: (err) => {
          console.error('Save failed:', err);
          this.isLoading = false;
          this.snackBar.open('Failed to save.', 'Close', {
            duration: 5000,
            horizontalPosition: 'right',
            verticalPosition: 'top',
            panelClass: ['snackbar-error'],
          });
        },
      });
  }

  refresh() {
    this.columnFilters = {};
    this.uniqueValuesCache = {};
    this.loadAndRenderChart(this.filters);
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  downloadCSV() {
    let filePath = '/assets/ecosystem.csv'; // Adjust path as needed
    const source = this.filters?.source?.[0]?.toLowerCase();
    switch (source) {
      case 'vpcr':
        filePath = '/assets/downloadFiles/[vpcr]ecosystem.csv';
        break;
      case 'vpi':
        filePath = '/assets/downloadFiles/ecosystem.csv';
        break;
      case 'pps/implementation':
        filePath = '/assets/downloadFiles/[pps]ecosystem.csv';
        break;
      case 'fap':
        filePath = '/assets/downloadFiles/ecosystem.csv';
        break;
      default:
        filePath = '/assets/downloadFiles/ecosystem.csv';
        break;
    }
    const link = document.createElement('a');
    link.href = filePath;
    link.click();
  }

  downloadData() {
    this.isLoading = true;
    const filters = { ...this.filters, ...this.columnFilters };
    if(this.data.downloadRequestKey){
      this.configService
      .fetchData2(
        this.data.downloadDataUrl,
        this.data.downloadFunctionName,
        filters,
        this.data,
        'post',
        { responseType: 'blob' as 'json', observe: 'response' as 'body' }
      )
      .subscribe({
        next: (response: any) => {
          const res: Blob = response.body; // The blob data

          //extract filename from headers
          let filename = 'exported_data.xlsx';
          const contentDisposition = response.headers?.get(
            'Content-Disposition'
          );
          if (contentDisposition) {
            const match = contentDisposition.match(/filename="?(.+)"?/);
            if (match && match[1]) filename = match[1];
          }

          // Create download link
          const blob = new Blob([res], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
          this.isLoading = false
        },
        error: ((err) => {
          this.isLoading = false;
          console.error('Download error:', err);
        })
      });
    }
    else{
    this.configService
      .fetchData(
        this.data.downloadDataUrl,
        this.data.downloadFunctionName,
        filters,
        this.data,
        'post',
        { responseType: 'blob' as 'json', observe: 'response' as 'body' }
      )
      .subscribe({
        next: (response: any) => {
          const res: Blob = response.body; // The blob data

          //extract filename from headers
          let filename = 'exported_data.xlsx';
          const contentDisposition = response.headers?.get(
            'Content-Disposition'
          );
          if (contentDisposition) {
            const match = contentDisposition.match(/filename="?(.+)"?/);
            if (match && match[1]) filename = match[1];
          }

          // Create download link
          const blob = new Blob([res], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
          this.isLoading = false
        },
        error: ((err) => {
          this.isLoading = false;
          console.error('Download error:', err);
        })
      });
    }
  }

  downloadExcel() {
  this.isLoading = true;

  const filters = { ...this.filters, ...this.columnFilters };

  this.configService.downloadExcel(
    this.data.downloadExcelDataUrl,
    this.data.downloadExcelFunctionName,
    filters,
    this.data,
    this.email
  ).subscribe({
    next: (data: any) => {
      this.isLoading = false;

      if (data?.data?.fileContent) {
        try {
          let base64 = data.data.fileContent;

          //  Debug logs (optional – can remove later)
          console.log('fileContent sample:', base64.substring(0, 100));
          console.log('fileContent length:', base64.length);

          //  Normalize base64
          base64 = base64.replace(/\s/g, '');
          const padding = base64.length % 4;
          if (padding) {
            base64 += '='.repeat(4 - padding);
          }

          // Decode base64
          const byteCharacters = atob(base64);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }

          const blob = new Blob([new Uint8Array(byteNumbers)], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          });

          //  Filename fallback
          const filename = data.data.fileName || 'exported_data.xlsx';

          //  Trigger download
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);

        } catch (e) {
          console.error('Error processing base64 file content:', e);
          this.snackBar.open('Failed to decode downloaded file.', 'Close', {
            duration: 5000,
            horizontalPosition: 'right',
            verticalPosition: 'top',
            panelClass: ['snackbar-error'],
          });
        }
      } else {
        console.error('Invalid download response:', data);
        this.snackBar.open(
          'Download failed: Response did not contain file content.',
          'Close',
          {
            duration: 5000,
            horizontalPosition: 'right',
            verticalPosition: 'top',
            panelClass: ['snackbar-error'],
          }
        );
      }
    },

    error: (err: any) => {
      this.isLoading = false;
      console.error('Download error:', err);
      this.snackBar.open('Download failed.', 'Close', {
        duration: 5000,
        horizontalPosition: 'right',
        verticalPosition: 'top',
        panelClass: ['snackbar-error'],
      });
    }
  });
}



  private _getFileExtension(filename: string): string {
    const index = filename.lastIndexOf('.');
    return index !== -1 ? filename.substring(index) : '';
  }
  
  private _handleUpload(uploadObservable: Observable<any>) {
    uploadObservable.subscribe({
      next: (res: any) => {
        this.snackBar.open(res.message, 'Close', {
          duration: 5000,
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
        this.refresh();
      },
      error: () => {
        this.isLoading = false;
        this.snackBar.open('Upload error', 'Close', {
          duration: 5000,
          horizontalPosition: 'right',
          verticalPosition: 'top',
          panelClass: ['snackbar-error'],
        });
      },
    });
  }

  upload() {
    const dialogRef = this.dialog.open(FileUploadDialogComponent, {
      width: '400px',
      disableClose: true,
      data: { excel: false },
    });

    dialogRef.afterClosed().subscribe((file: File | null) => {
      if (!file) return;
      this.isLoading = true;
      const uploadServiceObservable = this.configService.upload(
        file,
        this.data.uploadUrl,
        this.filters.project_category[0],
        this.email
      );
      this._handleUpload(uploadServiceObservable);
    });
  }

  uploadExcel() {
    const dialogRef = this.dialog.open(FileUploadDialogComponent, {
      width: '400px',
      disableClose: true,
      data: { excel: true },
    });

    dialogRef.afterClosed().subscribe((file: File | null) => {
      if (!file) return;
      this.isLoading = true;
      const uploadServiceObservable = this.appConfigService.uploadexcel(
        file,
        this.data.uploadExcelUrl,
        this.filters.project_category[0],
        this.email
      );
      this._handleUpload(uploadServiceObservable);
    });
  }
  getHeaderClass(column: any) {
    return column.auto ? 'auto-header' : '';
  }
  getCellClass(column: any) {
    const align = column.text_align || 'center'; // default to center if not set
    return `align-${align}`;
  }
  getColumnTotal(columnKey: string): number {
    const data =
      this.selectedRows && this.selectedRows.length > 0
        ? this.selectedRows
        : this.rows;
    if (data.length === 0) return 0;

    return data.reduce((sum: number, row: any) => {
      const value = parseFloat(row[columnKey]) || 0;
      return sum + value;
    }, 0);
  }

  applyFilters(event?: string) {
    this.rows = this.originalRows.filter((row) => {
      return Object.keys(this.columnFilters).every((col) => {
        const selectedValues = this.columnFilters[col];
        if (!selectedValues || selectedValues.length === 0) return true;

        const cellValue = row[col];

        // If the cell has multiple values (multi-select)
        if (Array.isArray(cellValue)) {
          // Check if any selected value matches any in cellValue
          return cellValue.some((v) => selectedValues.includes(v));
        }

        // For single values, simple includes check
        return selectedValues.includes(cellValue);
      });
    });

    if (event === 'close') {
      this.closeMenu();
    }
  }

  clearAllFilters() {
    Object.keys(this.columnFilters).forEach((key) => {
      this.columnFilters[key] = [];
    });
    this.searchText = '';
    this.uniqueValuesCache = {};
    this.rows = this.originalRows;
    this.applyFilters();
  }

  clearFilter(columnProp: string | undefined) {
    if (!columnProp) return;
    this.columnFilters[columnProp] = [];
    this.searchText = '';
    this.uniqueValuesCache = {};
    this.applyFilters();
    this.closeMenu();
  }

  onFilterChange(column: any, value: any, checked: boolean) {
    if (!this.columnFilters[column]) this.columnFilters[column] = [];
    if (checked) {
      this.columnFilters[column].push(value);
    } else {
      this.columnFilters[column] = this.columnFilters[column].filter(
        (v: any) => v !== value
      );
    }
  }

  searchText: string = '';
  uniqueValuesCache: { [key: string]: any[] } = {};
  activeColumn: any = null;

  filterSearch(columnProp: string | undefined, event: any): void {
    if (!columnProp) return;
    this.searchText = (event.target.value || '').toLowerCase();
  }

  getUniqueValues(columnProp: string | undefined): any[] {
    if (!columnProp) return [];

    if (!this.uniqueValuesCache[columnProp]) {
      // Flatten values safely, supporting arrays and primitives
      const allValues = this.originalRows.flatMap((row: any) => {
        const value = row[columnProp];

        if (Array.isArray(value)) {
          return value; // multi-select → expand values
        } else if (value !== null && value !== undefined) {
          return [value]; // single value
        } else {
          return []; // skip null/undefined
        }
      });

      // Deduplicate while keeping primitives clean
      this.uniqueValuesCache[columnProp] = Array.from(new Set(allValues));
    }

    const allUnique = this.uniqueValuesCache[columnProp];

    // Apply case-insensitive search if needed
    if (!this.searchText) return allUnique;
    return allUnique.filter((v) =>
      (v ?? '').toString().toLowerCase().includes(this.searchText.toLowerCase())
    );
  }

  isValueChecked(columnProp: string | undefined, value: any): boolean {
    if (!columnProp) return false;
    return this.columnFilters[columnProp]?.includes(value) ?? false;
  }

  activeTrigger: MatMenuTrigger | null = null;
  openFilter(column: any, trigger: MatMenuTrigger, event: MouseEvent) {
    event.stopPropagation();

    // Close any previously open filter menu
    if (this.activeTrigger && this.activeTrigger !== trigger) {
      this.activeTrigger.closeMenu();
    }

    this.activeColumn = column;
    this.activeTrigger = trigger;
    this.searchText = '';

    // Open the new menu
    trigger.openMenu();
  }

  closeMenu(event?: Event) {
    event?.stopPropagation();
    if (this.activeTrigger) {
      this.activeTrigger.closeMenu();
      this.activeTrigger = null;
    }
    this.activeColumn = null;
    this.searchText = '';
  }

  onSort(event: any) {
    const sort = event.sorts[0];
    const prop = sort.prop;
    const dir = sort.dir;

    this.rows.sort((a, b) => {
      let valA = a[prop];
      let valB = b[prop];

      // Convert from strings if your inputs are textboxes
      if (!isNaN(valA)) valA = +valA;
      if (!isNaN(valB)) valB = +valB;

      if (valA < valB) return dir === 'asc' ? -1 : 1;
      if (valA > valB) return dir === 'asc' ? 1 : -1;
      return 0;
    });

    this.rows = [...this.rows]; // trigger change detection
  }
  /** Check if all values are selected */
  areAllSelected(columnProp: string | undefined): boolean {
    if (!columnProp) return false;
    const allValues = this.getUniqueValues(columnProp);
    const selectedValues = this.columnFilters[columnProp] || [];
    return (
      allValues.length > 0 && allValues.every((v) => selectedValues.includes(v))
    );
  }

  /** Check if partially selected */
  selectPerOne(columnProp: string | undefined): boolean {
    if (!columnProp) return false;
    const allValues = this.getUniqueValues(columnProp);
    const selectedValues = this.columnFilters[columnProp] || [];
    return (
      selectedValues.length > 0 && selectedValues.length < allValues.length
    );
  }

  /** Toggle all selections */
  toggleAll(columnProp: string | undefined, checked: boolean): void {
    if (!columnProp) return;
    const allValues = this.getUniqueValues(columnProp);

    if (checked) {
      // Select all visible (filtered) values
      this.columnFilters[columnProp] = [...allValues];
    } else {
      // Deselect all
      this.columnFilters[columnProp] = [];
    }
  }

  //Highlighting unmatched values in dropdown columns

  isBlank(value: any): boolean {
    return value === null || value === undefined || value === '';
  }

  isValueInList(value: any, list: any[]): boolean {
    if (this.isBlank(value)) return true; // ignore blanks
    return list.some((opt) => (opt.value ?? opt) === value);
  }

  getUnmatchedValues(values: any[], list: any[]): any[] {
    if (!Array.isArray(values)) return [];
    const validValues = list.map((opt) => opt.value ?? opt);
    return values.filter((v) => !this.isBlank(v) && !validValues.includes(v));
  }

  hasUnmatchedValues(values: any, list: any[]): boolean {
    if (Array.isArray(values)) {
      return this.getUnmatchedValues(values, list).length > 0;
    } else {
      return !this.isBlank(values) && !this.isValueInList(values, list);
    }
  }
  //-----------------------------------------------------

  isCellInvalid(row: any, column: any) {
    // If neither highlightInvalid nor mandatory+highlightInvalid applies → valid
    if (!column.highlightInvalid) return false;

    const value = row[column.prop];

    // Mandatory blank (only if highlightInvalid=true)
    if (column.mandatory && this.isBlank(value)) {
      return true;
    }

    // Dropdown logic
    if (column.type === 'dropdown') {
      if (column.isMultiSelect) {
        return this.hasUnmatchedValues(value, column.list);
      } else {
        return !this.isValueInList(value, column.list);
      }
    }
    return false;
  }

  isRowInvalid(row: any) {
    return this.data.headers.some((col: any) => {
      if (!col.highlightInvalid) return false;
      return this.isCellInvalid(row, col);
    });
  }

  toggleInvalidFilter() {
    this.showInvalidOnly = !this.showInvalidOnly;
    this.applyInvalidFilter();
  }
  applyInvalidFilter() {
    if (this.showInvalidOnly) {
      this.rows = this.originalRows.filter((row) => this.isRowInvalid(row));
    } else {
      this.rows = [...this.originalRows]; // reset
    }
  }
}
