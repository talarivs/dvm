import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ConfigService } from '../../shared-services/config.service';

@Component({
  selector: 'app-custom-filter',
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatSelectModule, FormsModule],
  templateUrl: './custom-filter.component.html',
  styleUrl: './custom-filter.component.scss'
})
export class CustomFilterComponent {
  @Input() filters!: any;
  @Output() filtersChanged = new EventEmitter<any>();

  selectedValues: any = {};

  constructor(private configService: ConfigService) { }
  ngOnInit(): void {
    if (this.filters?.content) {
      this.filters.content.forEach((filter: any) => {
        if (filter.apiUrl) {
          this.configService.getApi(filter.apiUrl,{},filter.functionName,[filter.key])
            .subscribe({
              next: (res: any) => {
                filter.optionsList = res?.[filter.respKey] || [];
                this.setDefaultSelection(filter);
                this.emitSelections();
              },
              error: (err: any) => {
                console.error(`Error fetching ${filter.key} options:`, err);
                filter.optionsList = [];
                this.setDefaultSelection(filter);
              }
            });
        } else if (filter.data) {
          filter.optionsList = filter.data;
          this.setDefaultSelection(filter);
        } else {
          filter.optionsList = ['Option 1', 'Option 2', 'Option 3'];
          this.setDefaultSelection(filter);
        }
      });
      this.emitSelections();
    }
  }

  private setDefaultSelection(filter: any): void {
    if (filter.isMultiSelect) {
      this.selectedValues[filter.key] = ['All'];
    } else {
      const first = filter.optionsList?.[0];
      this.selectedValues[filter.key] =
        typeof first === 'object' ? first.viewValue : first;
    }
  }


  toggleAllSelection(filter: any) {
    if (
      this.selectedValues[filter.key]?.includes('All') ||
      this.selectedValues[filter.key]?.length === 0
    ) {
      this.selectedValues[filter.key] = ['All'];
    } else {
      this.selectedValues[filter.key] = [];
    }

    this.emitSelections();
  }

  toggleSingleSelection(filter: any) {
    if (this.selectedValues[filter.key]?.includes('All')) {
      this.selectedValues[filter.key] = this.selectedValues[filter.key].filter(
        (val: string) => val !== 'All'
      );
    }

    if (
      this.selectedValues[filter.key]?.length === filter.optionsList.length ||
      this.selectedValues[filter.key]?.length === 0
    ) {
      this.selectedValues[filter.key] = ['All'];
    }

    this.emitSelections();
  }


  emitSelections() {
  this.filtersChanged.emit(this.selectedValues);
  }
}
