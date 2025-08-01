import { Component, Input, OnInit } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { ConfigService } from '../../shared-services/config.service';
import { CommonModule } from '@angular/common';

export interface PeriodicElement {
  name: string;
  position: number;
  weight: number;
  symbol: string;
}

// const ELEMENT_DATA: PeriodicElement[] = [
//   { position: 1, name: 'Hydrogen', weight: 1.0079, symbol: 'H' },
//   { position: 2, name: 'Helium', weight: 4.0026, symbol: 'He' },
//   { position: 3, name: 'Lithium', weight: 6.941, symbol: 'Li' },
//   { position: 4, name: 'Beryllium', weight: 9.0122, symbol: 'Be' },
//   { position: 5, name: 'Boron', weight: 10.811, symbol: 'B' },
//   { position: 6, name: 'Carbon', weight: 12.0107, symbol: 'C' },
//   { position: 7, name: 'Nitrogen', weight: 14.0067, symbol: 'N' },
//   { position: 8, name: 'Oxygen', weight: 15.9994, symbol: 'O' },
//   { position: 9, name: 'Fluorine', weight: 18.9984, symbol: 'F' },
//   { position: 10, name: 'Neon', weight: 20.1797, symbol: 'Ne' },
// ];

@Component({
  selector: 'app-table',
  imports: [MatTableModule, CommonModule],
  standalone: true,
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss',
})
export class TableComponent implements OnInit {
  @Input() data!: any;
  displayedColumns: string[] = [];
  columnLabels: { [key: string]: string } = {};
  dataSource: any[] = [];

  constructor(private configService: ConfigService) {}

  ngOnInit(): void {
    if (!this.data?.apiUrl) {
      console.error('API URL not provided');
      return;
    }

    this.configService.getData(this.data?.apiUrl).subscribe({
      next: (res: any) => {
        let tableData = res.data || [];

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
