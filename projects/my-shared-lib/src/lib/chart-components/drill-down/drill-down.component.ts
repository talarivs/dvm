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
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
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
  flattenedRows: any[] = [];
  visibleColumns: any[] = [];
  rawData: any;
  showTotalLevels: number[] = [];
  private filterSub!: Subscription;
  @ViewChild('treeCell', { static: true }) treeCell!: TemplateRef<any>;
  selectedCell: any;
  isLoading = true;
  customerName = '';
  customerSpec = '';
  constructor(
    private configService: ConfigService,
    private router: Router,
    private globalFilterService: GlobalFilterService
  ) {
    this.globalFilterService.filter$.subscribe((filters) => {
      if (Object.keys(filters).length !== 0) {
        this.loadAndRenderChart(filters);
      }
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

    if (data.length > 0) {
      const grandTotalRow = this.createTotalRow(data, 1, 'Total');
      result.push(grandTotalRow);
    }

    this.flattenedRows = result;
  }

  updateVisibleColumns(): void {
    const expandedLevels = new Set<number>();
    this.flattenedRows.forEach((row) => {
      if (row.expanded) {
        expandedLevels.add(row.level);
      }
    });

    let encounteredExpandable = false;

    this.visibleColumns = this.data.headers
      .map((header: any, index: number) => {
        if (header.expandabile) {
          const column: any = {
            name: header.name,
            cellTemplate: this.treeCell,
            levelIndex: index,
          };

          if (!encounteredExpandable || expandedLevels.has(index)) {
            encounteredExpandable = true;
            return column;
          } else {
            return null;
          }
        } else {
          return {
            name: header.name,
            prop: header.prop,
            width: header.width || undefined,
          };
        }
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
      const columnProp = event.column.prop || this.toProp(event.column.name);
      const cellValue = event.row['name'];
      if (columnProp == 'customerName') {
        this.customerName = cellValue;
      } else if (columnProp == 'customerSpec') {
        this.customerSpec = cellValue;
      }
    }
  }

  // navigateTo(page: string, row: any): void {
  //   this.router.navigate([`/${page}`], {
  //     queryParams: { customerName: this.customerName,customerSpec:this.customerSpec},
  //   });
  // }

  navigateTo(path: string, row: any): void {
    const queryParams: any = {};

    if (row?.name) queryParams.customerSpec = row.name;

    const queryString = new URLSearchParams(queryParams).toString();
    const fullUrl = `${location.origin}/${path}?${queryString}`;

    console.log('Navigating to:', fullUrl);
    window.open(fullUrl, '_blank');
  }
}
