import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  Output,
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
import { auditTime, filter, Subject, takeUntil } from 'rxjs';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalService } from '../../shared-services/global.service';
import { ColumnMode, NgxDatatableModule } from '@swimlane/ngx-datatable';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatRadioModule } from '@angular/material/radio';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FileUploadDialogComponent } from '../../global-components/file-upload-dialog/file-upload-dialog.component';
import { MatDialog } from '@angular/material/dialog';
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
  ],
  templateUrl: './dynamic-table.component.html',
  styleUrl: './dynamic-table.component.scss',
})
export class DynamicTableComponent {
  @Input() rows: any[] = [];
  @Input() isEditMode = false;
  @Input() loading: boolean = false;
  @Input() data!: any;
  selectedFilter: string = '=0'; // default
  @Output() rowsSelected = new EventEmitter<any[]>();
  columnMode: ColumnMode = ColumnMode.force;

  selection = new SelectionModel<any>(true, []); // multiple selection

  private destroy$ = new Subject<void>();
  public hasError = false;
  public errorMessage = '';
  filters: any;
  totalBudget = 0;
  isLoading = true;
  fullData: any;
  selectedFiles: File[] = [];

  constructor(
    private configService: ConfigService,
    private filterState: GlobalService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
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
        console.log(this.filters)
        this.loadAndRenderChart(filters.filter);
      });
  }

  formatCost(value: number): string {
	const roundedValue = Math.round(value); // Round the value
	return new Intl.NumberFormat('en-US').format(roundedValue); // Format with commas
	}

  private loadAndRenderChart(filters?: any): void {
    this.isLoading = true;
    if (this.data.multiHeader) {
      this.configService.getConfigData(this.data.headerUrl).subscribe({
        next: (res: any) => {
          const filterKey = filters.source[0].toLowerCase();
          if (res[filterKey]) {
            this.data.attributeNames = res[filterKey].attributes || [];
            this.data.headers = res[filterKey].headres || [];
            this.filters = {
              ...this.filters,
              ...this.data.additionalFilters.reduce((acc: any, obj: any) => {
                return { ...acc, ...obj };
              }, {})
            };
            this.getRows();
          } else {
            console.log(`No data found for filter key: ${filterKey}`);
            this.data.attributeNames = [];
            this.data.headers = [];
          }
        },
        error: () => { },
      });
    }
    else {
      this.getRows();
    }
  }


  getRows() {
    this.data.costFilter = this.data.costFilter ? this.selectedFilter : null,
      this.configService
        .getApi(
          this.data.apiUrl,
          this.filters,
          this.data
        )
        .subscribe({
          next: (res) => {
            this.rows = this.data.respKey
              ? res?.responseData?.[0]?.[this.data.respKey] ??
              res?.[this.data.respKey] ??
              []
              : res ?? [];
            this.rows = this.rows.map((r: any) => ({
              ...r,
              row_status: 'unchanged', // track row state
              total_cost: r.total_cost != null ? this.formatCost(r.total_cost) : r.total_cost
            }));
            this.fullData =
              res?.responseData?.[0] ?? res?.[this.data.respKey] ?? [];
            const isEmpty = !this.rows || !this.rows?.length;
            this.isLoading = false;
            if (isEmpty) {
              this.hasError = true;
              this.errorMessage = 'No data found for the selected filters.';
            } else {
              this.hasError = false;
            }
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
    this.totalBudget = 0;
  }

  exitEdit() {
    this.isEditMode = false;
    this.selection.clear();
    this.totalBudget = 0;
    this.loadAndRenderChart(this.filters);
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
  }

  deleteRow(index: number) {
    this.rows[index].is_deleted = true;
    this.rows = [...this.rows];
    this.rows[index].row_status = 'deleted';
  }

  toggleRow(row: any) {
    this.selection.toggle(row);
    this.totalBudget = this.selection.selected
      .map((row: any) => Number(row.investment_estimate) || 0)
      .reduce((sum: any, value: any) => sum + value, 0);
  }

  isSelected(row: any): boolean {
    return this.selection.isSelected(row);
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
  }

  onDateChange(rowIndex: number, prop: string, date: Date | null) {
    this.rows[rowIndex][prop] = date; // keep as Date object
  }
  selectFilter(filter: string) {
    this.selectedFilter = filter;
    this.loadAndRenderChart(this.filters);
  }
  save() {
    this.isLoading = true;

    const source = this.filters?.source?.[0]?.toLowerCase() || '';

    let changedRows = this.rows.filter(
      (row: any) =>
        row.row_status === 'edited' || row.row_status === 'new' || row.row_status === 'deleted'
    );

    if (!changedRows || changedRows.length === 0) {
      this.snackBar.open('No changes to save.', 'Close', {
        duration: 3000,
        horizontalPosition: 'right',
        verticalPosition: 'top',
      });
      this.isLoading = false; // Also stop loading here
      return;
    }

    if (source === 'vpcr' && this.data.functionName !== 'simulationReadService') {
      const invalidRows = changedRows.filter(
        (row: any) =>
          !row.is_deleted && (!row['vpcr_type'] || !row['vpcr_number'])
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
    changedRows = changedRows.map(({ row_status, ...rest }) => rest);

    this.configService.saveData(changedRows, this.filters?.source?.[0], this.data.saveUrl).subscribe({
      next: () => {
        this.snackBar.open('Records updated successfully!', 'Close', {
          duration: 5000,
          horizontalPosition: 'right',
          verticalPosition: 'top',
          panelClass: ['snackbar-success'],
        });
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
    this.loadAndRenderChart(this.filters);
  }
  getFormattedDate(value: any): string {
    if (!(value instanceof Date)) return '';
    const d = value.getDate();
    const m = value.getMonth() + 1;
    const y = value.getFullYear();
    return `${d}.${m}.${y}`;
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  downloadCSV() {
    let filePath = '/assets/ecosystem.csv'; // Adjust path as needed
    const source = this.filters?.source?.[0]?.toLowerCase();
    switch (source) {
      case "vpcr":
        filePath = '/assets/downloadFiles/[vpcr]ecosystem.csv';
        break;
      case "vpi":
        filePath = '/assets/downloadFiles/ecosystem.csv';
        break;
      case "pps/implementation":
        filePath = '/assets/downloadFiles/[pps]ecosystem.csv';
        break;
      case "fap":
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
  private _getFileExtension(filename: string): string {
    const index = filename.lastIndexOf('.');
    return index !== -1 ? filename.substring(index) : '';
  }
  upload() {
    const dialogRef = this.dialog.open(FileUploadDialogComponent, {
      width: '400px',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((file: File | null) => {
      if (!file) return;

      const renamedFile = new File([file], 'ecosystem' + this._getFileExtension(file.name), {
        type: file.type,
      });

      const formData = new FormData();
      formData.append('fileBytes', renamedFile);
      this.configService.upload(renamedFile, this.data.uploadUrl).subscribe({
        next: (res: any) => {
          this.snackBar.open(res.message, 'Close', {
            duration: 5000,
            horizontalPosition: 'right',
            verticalPosition: 'top',
          });
        },
        error: () => {
          this.snackBar.open('Upload error', 'Close', {
            duration: 5000,
            horizontalPosition: 'right',
            verticalPosition: 'top',
            panelClass: ['snackbar-error'],
          });
        },
      });
    });
  }
}
