import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ColumnMode, NgxDatatableModule } from '@swimlane/ngx-datatable';
import { ConfigService } from '../../shared-services/config.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'lib-popup-table',
  imports: [
    CommonModule,
    NgxDatatableModule,
    MatDialogModule,
    CommonModule,
    MatProgressSpinnerModule,
    MatIconModule,
  ],
  templateUrl: './popup-table.component.html',
  styleUrl: './popup-table.component.scss',
})
export class PopupTableComponent {
  grandTotal: number = 0;
  columnMode: ColumnMode = ColumnMode.force;
  rows: any;
  private unSubscribe$: Subject<void> = new Subject();

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private configService: ConfigService
  ) {}
  isLoading = false;

  ngOnInit() {
    this.isLoading = true;
    this.data.includeMasterFilter = true;
    this.configService
      .fetchData(
        this.data.apiUrl,
        this.data.functionName,
        this.data.filter,
        this.data
      )
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res) => {
          this.rows = res?.responseList?.[0].responseData
            ? res?.responseList?.[0].responseData
            : res?.responseList?.[0]['phe-summary'][0].records;
          this.isLoading = false;
        },
        error: (err) => {
          this.isLoading = false;
        },
      });
  }
  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
  }
}
