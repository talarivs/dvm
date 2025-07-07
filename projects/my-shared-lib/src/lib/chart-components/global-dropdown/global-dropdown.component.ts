import { Component, OnInit } from '@angular/core';
import { ChartService } from '../../shared-services/chart.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-global-dropdown',
  imports: [CommonModule, FormsModule, MatFormFieldModule,
    MatSelectModule,
    MatOptionModule,
  MatInputModule],
  templateUrl: './global-dropdown.component.html',
  styleUrl: './global-dropdown.component.scss'
})
export class GlobalDropdownComponent implements OnInit {

  dropdownLabel = 'Select Year';
  dropdownOptions: number[] = [];
  selectedYear!: number;

  constructor(private chartService: ChartService, private http: HttpClient) { }

  ngOnInit(): void {
    this.http.get<any>('assets/chart-mock-data/dropdown-data.json').subscribe(data => {
      this.dropdownOptions = data.options;
      this.dropdownLabel = data.label;
      this.selectedYear = data.default;
      // this.chartService.setSelectedYear(this.selectedYear);
       this.chartService.setSelection('year', this.selectedYear);
    });
  }

  onYearChange(year: number): void {
    this.selectedYear = year;
    // this.chartService.setSelectedYear(year);
    this.chartService.setSelection('year', year);
  }
}