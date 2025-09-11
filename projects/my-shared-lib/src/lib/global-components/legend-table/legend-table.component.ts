import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-legend-table',
  imports: [CommonModule, FormsModule],
  templateUrl: './legend-table.component.html',
  styleUrl: './legend-table.component.scss'
})
export class LegendTableComponent {
  @Input() data!: any;

  grid: string[][] = [];

  ngOnInit(): void {
    this.buildGrid();
  }

  ngOnChanges(): void {
    this.buildGrid();
  }

  private buildGrid(): void {
    if (!this.data?.options || !this.data?.columns) return;

    this.grid = [];
    for (let i = 0; i < this.data.options.length; i += this.data.columns) {
      this.grid.push(this.data.options.slice(i, i + this.data.columns));
    }
  }
}
