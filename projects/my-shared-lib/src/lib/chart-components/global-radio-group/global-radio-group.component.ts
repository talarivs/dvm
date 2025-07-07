import { Component, Input, OnInit } from '@angular/core';
import { ChartService } from '../../shared-services/chart.service';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-global-radio-group',
  imports: [MatRadioGroup,MatRadioButton,FormsModule,CommonModule],
  templateUrl: './global-radio-group.component.html',
  styleUrl: './global-radio-group.component.scss'
})
export class GlobalRadioGroupComponent implements OnInit {
  radioLabel: string = '';
  radioOptions: string[] = [];
  selectedRegion!: string;

  constructor(private chartService: ChartService, private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<any>('assets/chart-mock-data/radio-data.json').subscribe(data => {
      this.radioLabel = data.label;
      this.radioOptions = data.options;
      this.selectedRegion = data.default;

      this.chartService.setSelection('region', this.selectedRegion);
    });
  }

  onRegionChange(value: string) {
    this.selectedRegion = value;
    this.chartService.setSelection('region', value);
  }
}