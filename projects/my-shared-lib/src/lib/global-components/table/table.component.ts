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
  imports: [MatTableModule, CommonModule, MatProgressSpinnerModule],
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
    //  this.loadAndRenderChart();
     this.globalFilterService.filter$
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe((filters: any) => {
        this.filter = filters;
        // if (filters?.widgetId === this.widgetId) return;
        this.isLoading = true;
        this.loadAndRenderChart(filters);
      });
    }

  private loadAndRenderChart(filters?: any): void {
    // const payload = this.buildPayload();

    this.configService
      .getConfig(this.data.apiUrl, filters)
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res: any) => {
           let tableData = res?.options || [];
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
          this.data?.headerColumns?.map((col: any) => [col.key, col.label]) ||
[]
        );
        },
        error: (err) => {
          this.isLoading = false;
          console.error('Error loading table data', err);
        },
      });
  }
  private buildPayload(): any {
    const defaultWhere = [
      // {
      // Customer Name : 'NA',
      // Latest Shop Order flag : 'True',
      // Customer spec : ' ',
        
      // },
      // {
      //   attributeName: 'latest_shop_order_flag',
      //   operator: '=',
      //   attributeValues: [true],
      //   logicalOperator: 'AND',
      // },
      // {
      //   attributeName: 'customer_spec',
      //   operator: '!=',
      //   attributeValues: [''],
      //   logicalOperator: '',
      // },
    ];

    const userFilter = this.filter;
    if (
      userFilter?.selectedKey &&
      userFilter?.selectedValue &&
      userFilter?.selectedValue.length > 0
    ) {
      defaultWhere.push({
        attributeName: userFilter.selectedKey,
        operator: '=',
        attributeValues: [userFilter.selectedValue],
        logicalOperator: 'AND',
      });
    }

    return {
      filter: {
        where: defaultWhere,
        join: {},
        orderBy: {},
      },
    };
  }
}
