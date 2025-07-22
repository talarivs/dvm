import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  Input,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { ConfigService } from '../../shared-services/config.service';
import { MatMenuModule } from '@angular/material/menu';
import { combineLatest } from 'rxjs';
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
export class DrillDownComponent implements AfterViewInit {
  @Input() data!: any;
  grandTotalRow: any;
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

  @ViewChild('treeCell', { static: true }) treeCell!: TemplateRef<any>;
  @ViewChild('percentageCell', { static: true })
  percentageCell!: TemplateRef<any>;
  @ViewChild('numberCell', { static: true }) numberCell!: TemplateRef<any>;

  selectedCell: any;
  isLoading = true;
  customerSpec = '';
  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {
    combineLatest([
      this.globalFilterService.filter$,
      this.globalFilterService.currentFilter$,
    ]).subscribe(([filters, currentFilter]) => {
      const deleteKey: any = this.data?.deleteKey;
      if (
        currentFilter?.key === 'button' ||
        deleteKey?.includes(currentFilter?.key)
      )
        return;
      const triggerWidgetId = filters?.widgetId;
      const listenerIds = this.data?.filterListner || [];

      deleteKey?.forEach((key: any) => {
        if (key in filters.requestParams) {
          delete filters.requestParams[key];
        }
      });

      if (triggerWidgetId && !listenerIds.includes(triggerWidgetId)) return;

      this.loadAndRenderChart(filters);
    });
  }

  ngAfterViewInit(): void {
    this.loadAndRenderChart();
  }

  private loadAndRenderChart(filters?: any): void {
    this.configService.getConfig(this.data?.apiUrl, filters).subscribe({
      next: (res) => {
        this.rawData = res;
        this.showTotalLevels = this.getShowTotalLevels();
        this.grandTotalRow = this.createTotalRow(this.rawData, 1, 'Total');
        this.flattenTree(this.rawData);
        this.updateVisibleColumns();
        this.isLoading = false;
      },
      error: () => {},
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
            const totalRow = this.createTotalRow(node.children, level, `Total`);
            result.push(totalRow);
          }
        }
      }
    };
    traverse(data);
    this.flattenedRows = result;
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
        const column: any = {
          name: header.name,
          prop: header.prop,
          width: header.width || undefined,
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

  createTotalRow(children: any[], level: number, label: string): any {
    const totalRow: any = {
      name: 'Total',
      level,
      isTotal: true,
    };

    const numericFields = this.data.headers
      .filter((h: any) => !h.expandabile && !h.showTotal)
      .map((h: any) => this.toProp(h.name));

    numericFields.forEach((field: any) => {
      totalRow[field] = children.reduce(
        (acc, child) => acc + (child[field] || 0),
        0
      );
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
  onCellActivate(event: any) {
    if (event.type === 'click') {
      if (event.column.name == 'Customer Spec') {
        this.customerSpec = event.row['name'];
        this.globalFilterService.updateFilterSelection(
          'id',
          event.row['id'],
          false,
          this.widgetId
        );
        this.globalFilterService.updateFilterSelection(
          'customer_spec',
          [this.customerSpec],
          false,
          this.widgetId
        );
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
}
