import { HttpClient } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { ChartService } from '../../shared-services/chart.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatOptionModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectChange, MatSelectModule } from '@angular/material/select';
import { MatRadioButton, MatRadioChange, MatRadioGroup } from '@angular/material/radio';


type SelectionType = 'year' | 'region';

@Component({
  selector: 'app-global-selection',
  imports: [CommonModule, FormsModule, MatFormFieldModule,
    MatSelectModule,
    MatOptionModule,
    MatInputModule,
    MatRadioButton,
    MatRadioGroup
  ],
  templateUrl: './global-selection.component.html',
  styleUrl: './global-selection.component.scss'
})



export class GlobalSelectionComponent implements OnInit {
  selectionModes: any[] = [];
  selectedType: 'year' | 'region' = 'year';
  selectedValue!: string | number;
  currentMode: any;

  constructor(private chartService: ChartService) { }

  ngOnInit() {

    this.chartService.getSelectionConfig().subscribe(config => {
      this.selectionModes = config.modes;
      this.selectedType = 'year';
      this.setMode(this.selectedType);
    });
  }

  setMode(type: 'year' | 'region') {
    this.currentMode = this.selectionModes.find(mode => mode.type === type);

    if (this.currentMode) {
      this.selectedValue = this.currentMode.default;
      this.chartService.setSelection(type, this.selectedValue);
    } else {
      console.error(`No selection mode found for type: ${type}`);
    }
  }
  onSelectionTypeChange(event: any) {
    this.setMode(event.value);
  }

  onOptionChange(value: string | number | MatSelectChange): void {
    const selected = (value as MatSelectChange)?.value ?? value;
    this.chartService.setSelection(this.selectedType, selected);
  }
}

