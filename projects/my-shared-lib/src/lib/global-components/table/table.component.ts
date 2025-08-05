import { AfterViewInit, Component, Input, OnInit } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { ConfigService } from '../../shared-services/config.service';
import { CommonModule } from '@angular/common';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { takeUntil } from 'rxjs/internal/operators/takeUntil';
import { Subject } from 'rxjs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';


@Component({
  selector: 'app-table',
  imports: [MatTableModule, CommonModule,  MatProgressSpinnerModule],
  standalone: true,
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss',
})
export class TableComponent implements AfterViewInit {
  @Input() data!: any;
  displayedColumns: string[] = [];
  filter: any;
  isLoading = true;
  columnLabels: { [key: string]: string } = {};
  dataSource: any[] = [];
  private unSubscribe$: Subject<void> = new Subject();

  constructor(    
      private configService: ConfigService,
      private globalFilterService: GlobalFilterService
    ) {}


  ngAfterViewInit(): void {
     this.globalFilterService.filter$
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe((filters: any) => {
        this.filter = filters;
        // if (filters?.widgetId === this.widgetId) return;
        this.isLoading = true;
        this.loadAndRenderChart(filters);
      });
    }

  // ngOnInit(): void {
  //   if (!this.data?.apiUrl) {
  //     console.error('API URL not provided');
  //     return;
  //   }

  //   this.configService.getData(this.data?.apiUrl).subscribe({
  //     next: (res: any) => {
  //       let tableData = res.data || [];

  //       // Compute difference if not already present
  //       tableData = tableData.map((row: any) => ({
  //         ...row,
  //         difference: row.proposed_option_price - row.current_option_price,
  //       }));

  //       // Sort by difference in descending order
  //       tableData.sort((a: any, b: any) => b.difference - a.difference);
  //       this.dataSource = tableData;

  //       this.displayedColumns =
  //         this.data?.headerColumns?.map((col: any) => col.key) || [];
  //       this.columnLabels = Object.fromEntries(
  //         this.data?.headerColumns?.map((col: any) => [col.key, col.label]) || []
  //       );
  //     },
  //     error: (err) => console.error('Error loading table config', err),
  //   });
  // }

   private loadAndRenderChart(filters?: any): void {
    this.configService.getConfig(this.data.apiUrl, {
      ...this.filter,
      useQueryParams: this.data?.useQueryParams || false,
    })
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res: any) => {
          debugger
           let tableData = res?.data || [];
          this.isLoading = false;
          // Compute difference if not already present
        tableData = tableData.map((row: any) => ({
          ...row,
          difference: row.proposed_option_price - row.current_option_price,
        }));

        // Sort by difference in descending order
        tableData.sort((a: any, b: any) => b.difference - a.difference);
        this.dataSource = tableData;

        this.displayedColumns =
          this.data?.headerColumns?.map((col: any) => col.key) || [];
        this.columnLabels = Object.fromEntries(
          this.data?.headerColumns?.map((col: any) => [col.key, col.label]) || []
        );
        },
       error: (err) => console.error('Error loading table config', err),
      });
  }
}
