import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, SimpleChanges } from '@angular/core';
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
import { MatDialog } from '@angular/material/dialog';
import { Subject, takeUntil } from 'rxjs';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalService } from '../../shared-services/global.service';

@Component({
  selector: 'lib-dynamic-table',
  imports: [CommonModule,
    MatTableModule,
    MatInputModule,
    FormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIconModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatProgressSpinnerModule],
  templateUrl: './dynamic-table.component.html',
  styleUrl: './dynamic-table.component.scss'
})
export class DynamicTableComponent {
  @Input() rows: any[] = [];
  @Input() isEditMode = false;
  @Input() loading: boolean = false;
  @Input() data!: any;

  @Output() rowsSelected = new EventEmitter<any[]>();
  @Output() rowsChange = new EventEmitter<any[]>();

  selection = new SelectionModel<any>(true, []); // multiple selection

  private destroy$ = new Subject<void>();
  public hasError = false;
  public errorMessage = '';
  constructor(
    private configService: ConfigService,
    private filterState: GlobalService,
  ) {
  }
  ngAfterViewInit() {
    console.log(this.data)

    this.filterState.filters$
      .pipe(takeUntil(this.destroy$))
      .subscribe((filters) => {
        setTimeout(() => this.loadAndRenderChart(filters.filter), 0);
      });
  }


  private loadAndRenderChart(filters?: any): void {
    this.configService.getApi(this.data.apiUrl, filters, this.data.functionName)
      .subscribe({
        next: (res) => {
          this.rows = res;
          const isEmpty =
            !this.rows ||
            !this.rows?.length;

          if (isEmpty) {
            this.hasError = true;
            this.errorMessage = 'No data found for the selected filters.';
          } else {
            this.hasError = false;
          }
        },
        error: () => {
          this.hasError = true;
          this.errorMessage = 'No Data available for the table.';
        },
      });
  }


  ngOnChanges(changes: SimpleChanges) {
    // clear when edit mode changes
    if (changes['isEditMode'] && !changes['isEditMode'].firstChange) {
      this.selection.clear();
      this.rowsSelected.emit([]);
    }

    // clear when loading becomes true
    if (changes['loading'] && changes['loading'].currentValue === true) {
      this.selection.clear();
      this.rowsSelected.emit([]);
    }
  }
  enterEdit() {
    this.isEditMode = true;
  }

  exitEdit() {
    this.isEditMode = false;
  }

  get displayedColumns(): string[] {
    const cols = ['sno', ...this.data.headers
      .filter((col: any) => !(col.showOnEdit && !this.isEditMode))
      .map((col: any) => col.prop)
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

    // Auto-update total investment if relevant fields are updated
    if (['investment_parts', 'investment_people', 'investment_testing'].includes(prop)) {
      const row = this.rows[rowIndex];
      const parts = row['investment_parts'] || 0;
      const people = row['investment_people'] || 0;
      const testing = row['investment_testing'] || 0;
      row['investment_estimate'] = parts + people + testing;
    }
    if (['investment_year_26', 'investment_year_27', 'investment_year_28', 'investment_year_29', 'investment_year_30'].includes(prop)) {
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
  }

  toggleRow(row: any) {
    this.selection.toggle(row);
    this.rowsSelected.emit(this.selection.selected);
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
          newRow[col.prop] = col.selected ?? "";
        }
        else if (col.type === 'date') {
          newRow[col.prop] = null;
        }
        else {
          newRow[col.prop] = '';
        }
      }
    });
    this.rows = [...this.rows, newRow];
    this.rowsChange.emit(this.rows);
  }

  onDateChange(rowIndex: number, prop: string, date: Date | null) {
    this.rows[rowIndex][prop] = date; // ✅ keep as Date object
  }

  getFormattedDate(value: any): string {
    if (!(value instanceof Date)) return '';
    const d = value.getDate();
    const m = value.getMonth() + 1;
    const y = value.getFullYear();
    return `${d}.${m}.${y}`;
  }
}
