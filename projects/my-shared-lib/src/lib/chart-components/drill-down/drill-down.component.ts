import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, TemplateRef, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { NgxDatatableModule, SortType } from '@swimlane/ngx-datatable';
import { ConfigService } from '../../shared-services/config.service';

@Component({
  selector: 'lib-drill-down',
  imports: [NgxDatatableModule, CommonModule, MatIconModule],
  templateUrl: './drill-down.component.html',
  styleUrl: './drill-down.component.scss',
})
export class DrillDownComponent implements AfterViewInit {

  @Input() data!: any;
  flattenedRows: any[] = [];
  visibleColumns: any[] = [];
  rawData: any;
  @ViewChild('treeCell', { static: true }) treeCell!: TemplateRef<any>;

  constructor(private configService: ConfigService) { }

  ngAfterViewInit(): void {
    this.configService.getChartConfig(this.data?.apiUrl).subscribe({
      next: (value) => {
        this.rawData = value;
        this.flattenTree(this.rawData.data);
        this.updateVisibleColumns();
      },
      error: (err) => {
        console.error(err);
      },
    });
  }

  toggleExpand(row: any): void {
    row.expanded = !row.expanded;
    this.flattenTree(this.rawData.data);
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
        }
      }
    };

    traverse(data);
    this.flattenedRows = result;
  }

updateVisibleColumns(): void {
  const expandedLevels = new Set<number>();
  this.flattenedRows.forEach(row => {
    if (row.expanded) {
      expandedLevels.add(row.level);
    }
  });

  let encounteredExpandable = false;

  this.visibleColumns = this.rawData.headers.map((header: any, index: number) => {
    if (header.expandabile) {
      const column: any = {
        name: header.name,
        cellTemplate: this.treeCell,
        levelIndex: index,
      };

      // First expandable column is always shown
      if (!encounteredExpandable || expandedLevels.has(index)) {
        encounteredExpandable = true;
        return column;
      } else {
        return null; // hide this expandable level for now
      }
    } else {
      // Non-expandable: show based on raw data fields (like total_impact, price_range)
      return {
        name: header.name,
        prop: this.toProp(header.name),
      };
    }
  }).filter(Boolean);
}



  toProp(name: string): string {
    return name.toLowerCase().replace(/\s+/g, '_').replace(/[^\w]/g, '');
  }
}