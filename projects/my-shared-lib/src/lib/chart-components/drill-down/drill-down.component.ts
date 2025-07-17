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

@Component({
  selector: 'lib-drill-down',
  imports: [NgxDatatableModule, CommonModule, MatIconModule,MatMenuModule],
  templateUrl: './drill-down.component.html',
  styleUrl: './drill-down.component.scss',
})
export class DrillDownComponent implements AfterViewInit {
  @Input() data!: any;
  flattenedRows: any[] = [];
  visibleColumns: any[] = [];
  rawData: any;
  showTotalLevels: number[] = [];

  @ViewChild('treeCell', { static: true }) treeCell!: TemplateRef<any>;
  selectedCell:any;

  constructor(private configService: ConfigService,private router:Router) {}

  ngAfterViewInit(): void {
    this.configService.getConfig(this.data?.apiUrl).subscribe({
      next: (value) => {
        this.rawData = value;
        this.showTotalLevels = this.getShowTotalLevels();
        this.flattenTree(this.rawData);
        this.updateVisibleColumns();
      },
      error: (err) => {
        console.error(err);
      },
    });
  }

  toggleExpand(row: any): void {
    row.expanded = !row.expanded;
    this.flattenTree(this.rawData);
    this.updateVisibleColumns();
  }

  flattenTree(data: any[]): void {
    const result: any[] = [];
    console.log(data)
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
            prop: this.toProp(header.name),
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

  toProp(name: string){
  const header = this.data.headers.find((h:any) => h.name === name);
  return header?.prop;
}
  onCellActivate(event: any) {
    if (event.type === 'click') {
    const rowIndex = event.rowIndex;
    const columnProp = event.column.prop || this.toProp(event.column.name);
    const cellValue = event.row[columnProp];

    this.selectedCell = {
      rowIndex,
      columnProp
    };

    console.log('Selected cell value:', cellValue);
  }
}
navigateTo(page: string, row: any): void {
this.router.navigate([`/${page}`], {
    queryParams: { id: row.id }  // optional
  });
}
}
