import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  Input,
  OnDestroy,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { ConfigService } from '../../shared-services/config.service';
import { MatMenuModule } from '@angular/material/menu';
import { combineLatest, Subject, Subscription, takeUntil } from 'rxjs';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
@Component({
  selector: 'lib-drill-down',
  imports: [
    NgxDatatableModule,
    CommonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './drill-down.component.html',
  styleUrl: './drill-down.component.scss',
})
export class DrillDownComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  grandTotalRow: any;
  filter: any;
  previouSelection = '';
  @Input() set widgetId(val: string) {
    this._widgetId = val;
  }
  get widgetId(): string {
    return this._widgetId || this.data?.widgetId;
  }
  private _widgetId!: string;

  flattenedRows: any[] = [];
  visibleColumns: any[] = [];
  rawData: any;
  showTotalLevels: number[] = [];
  private filterSub!: Subscription;

  @ViewChild('treeCell', { static: true }) treeCell!: TemplateRef<any>;
  @ViewChild('percentageCell', { static: true })
  percentageCell!: TemplateRef<any>;
  @ViewChild('numberCell', { static: true }) numberCell!: TemplateRef<any>;
  @ViewChild('table') table: any;

  selectedCell: any;
  isLoading = true;
  customerName: any = [];
  engineModel: any = [];
  customerSpec = '';
  ids = '';
  private unSubscribe$: Subject<void> = new Subject();
  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {

  }

  ngAfterViewInit(): void {
    this.table.recalculate();
    this.filterSub = this.globalFilterService.filter$
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe((filters: any) => {
        this.filter = filters;
        if (filters?.widgetId === this.widgetId) return;
        this.isLoading = true;
        this.loadAndRenderChart(filters);
      });
  }

  private loadAndRenderChart(filters?: any): void {
    this.highlightedCells = []
    this.engineModel = [];
    this.customerName = [];
    this.customerSpec = '';
    this.ids = '';
    this.configService.getConfig(this.data.apiUrl, {
      ...this.filter,
      useQueryParams: this.data?.useQueryParams || false,
    })
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res: any) => {
          this.rawData = res.Data;
          this.showTotalLevels = this.getShowTotalLevels();
          this.grandTotalRow = this.setTotal(res.Total, 1);
          this.flattenTree(this.rawData);
          this.updateVisibleColumns();
          this.isLoading = false;
        },
        error: () => { },
      });
  }
  toggleExpand(row: any): void {
    row.expanded = !row.expanded;
    this.flattenTree(this.rawData);
    this.updateVisibleColumns();
  }

  flattenTree(data: any[]): void {
    const result: any[] = [];
    const traverse = (nodes: any[], parent: any = null): void => {
      for (const node of nodes) {
        node.parent = parent;
        result.push(node);

        if (node.expanded && node.children) {
          traverse(node.children, node);

          const level = node.children[0]?.level;
          if (this.showTotalLevels.includes(level)) {
            const totalRow = this.setTotal(node, level);
            result.push(totalRow);
          }
        }
      }
    };
    traverse(data);
    this.flattenedRows = result;
  }
  onSort(event: any): void {
    const sortProp = event.sorts[0].prop;
    const dir = event.sorts[0].dir; // 'asc' or 'desc'
    this.sortTree(this.rawData, sortProp, dir);
    this.flattenTree(this.rawData);
  }
  sortTree(data: any[], prop: string, dir: 'asc' | 'desc'): void {
    data.sort((a, b) => {
      const valA = a[prop];
      const valB = b[prop];

      if (valA == null) return 1;
      if (valB == null) return -1;

      if (typeof valA === 'string') {
        return dir === 'asc'
          ? valA.localeCompare(valB)
          : valB.localeCompare(valA);
      }

      return dir === 'asc' ? valA - valB : valB - valA;
    });

    for (const item of data) {
      if (item.children) {
        this.sortTree(item.children, prop, dir);
      }
    }
  }

  updateVisibleColumns(): void {
    const expandedLevels = new Set<number>();
    this.flattenedRows.forEach((row) => {
      if (row.expanded) {
        expandedLevels.add(row.level);
      }
    });

    this.visibleColumns = this.data.headers
      .map((header: any, index: number) => {
        if (header.expandabile && index > 0 && !expandedLevels.has(index)) {
          return null;
        }

        const column: any = {
          name: header.name,
          prop: header.prop,
          width: header.width || undefined,
          type: header.type || undefined,
        };

        if (header.expandabile) {
          column.cellTemplate = this.treeCell;
          column.levelIndex = index;
        }

        if (header.type === 'percentage') {
          column.cellTemplate = this.percentageCell;
        } else if (header.type === 'number') {
          column.cellTemplate = this.numberCell;
        }

        return column;
      })
      .filter(Boolean);
  }

  setTotal(total: any[], level: number): any {
    const totalRow: any = {
      name: 'Total',
      level,
      isTotal: true,
    };

    const numericHeaders = this.data.headers.filter(
      (h: any) => !h.expandabile && !h.showTotal
    );

    numericHeaders.forEach((h: any) => {
      const prop = h.prop;
      const value = total[prop];

      if (value != null && !isNaN(value)) {
        if (h.type === 'number') {
          totalRow[prop] = value.toFixed();
        } else if (h.type === 'percentage') {
          totalRow[prop] = value.toFixed(1);
        } else {
          totalRow[prop] = value;
        }
      } else {
        totalRow[prop] = '-';
      }
    });
    return totalRow;
  }

  getShowTotalLevels(): number[] {
    return this.data?.headers
      ?.map((h: any, index: number) =>
        h.expandabile && index !== 0 ? index + 1 : null
      )
      ?.filter((i: any) => i !== null);
  }

  toProp(name: string) {
    const header = this.data.headers.find((h: any) => h.name === name);
    return header?.prop;
  }

  highlightedCells: any = []
  onCellClick(rowIdx: number, column: any): void {
    const cellId = `${rowIdx}-${column.prop}` // ✅ Use backticks for template string
    const index = this.highlightedCells.indexOf(cellId);

    if (column.name === 'Customer Spec') {
      this.previouSelection = column.name;
      // Remove all existing selections
      this.highlightedCells = this.highlightedCells.filter(
        (id: any) => !id.endsWith(`-${column.prop}`)
      );
      // Add the new one
      if (index > -1) {
        this.highlightedCells.splice(index, 1);
      } else {
        this.highlightedCells.push(cellId);
      }
    } else {
      if (this.previouSelection == 'Customer Spec') {
        this.highlightedCells = this.highlightedCells.filter(
          (id: any) => !id.endsWith(`-${column.prop}`)
        );
      }
      this.previouSelection = column.name;
      // Toggle selection for other columns
      if (index > -1) {
        this.highlightedCells.splice(index, 1);
      } else {
        this.highlightedCells.push(cellId);
      }
    }
  }



  onCellActivate(event: any) {
    if (event.type === 'click') {
      if (event.column.name == 'Customer Name') {
        const selectedName = event.row['name'];
        const index = this.customerName.indexOf(selectedName);

        if (index > -1) {
          this.customerName.splice(index, 1);
        } else {
          this.customerName.push(selectedName);
        }
        this.globalFilterService.deleteKey('id');
        this.globalFilterService.deleteKey('customer_spec');
        this.globalFilterService.updateFilterSelection(
          'customer_name',
          this.customerName,
          false,
          this.widgetId
        );
      }
      if (event.column.name == 'Engine Model') {
        const selectedName = event.row['name'];
        const index = this.engineModel.indexOf(selectedName);

        if (index > -1) {
          this.engineModel.splice(index, 1);
        } else {
          this.engineModel.push(selectedName);
        }
        this.globalFilterService.deleteKey('id')
        this.globalFilterService.deleteKey('customer_spec')
        this.globalFilterService.updateFilterSelection(
          'engine_model_1',
          this.engineModel,
          false,
          this.widgetId
        );
      }
      if (event.column.name == 'Customer Spec') {
        this.globalFilterService.deleteKey('customer_name')
        this.globalFilterService.deleteKey('engine_model_1')

        console.log(this.customerSpec, event.row['name'])
        if (this.customerSpec != event.row['name']) {
          this.customerSpec = event.row['name'];
          this.globalFilterService.updateFilterSelection(
            'id',
            event.row['id'],
            false,
            this.widgetId,
            false
          );
          this.globalFilterService.updateFilterSelection(
            'customer_spec',
            event.row['name'],
            false,
            this.widgetId,
            true
          );
        }
        else {
          this.customerSpec = '';
          this.globalFilterService.deleteKey('customer_spec')
          this.globalFilterService.resetFilterSelection('id')
        }
      }
    }
  }
  navigateTo(path: string, row: any): void {
    const queryParams: any = {};
    if (row?.name) queryParams.customerSpec = row.name;
    const queryString = new URLSearchParams(queryParams).toString();
    const fullUrl = `${location.origin}/${path}?${queryString}`;
    window.open(fullUrl, '_blank');
  }

  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
  }
}


