import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalService } from '../../shared-services/global.service';
import { map, catchError, of, forkJoin } from 'rxjs';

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

  constructor(private configService: ConfigService, private filterState: GlobalService,
  ) { }
ngOnInit(): void {
  if (!this.filters?.content) return;

  const apiObservables: any[] = [];
  const staticFilters: any[] = [];

  this.filters.content.forEach((filter: any) => {
    if (filter.apiUrl) {
      const data={
        functionName:filter.functionName,
        attributeNames:[filter.key]
      }
      const obs = this.configService

        .getApi(filter.apiUrl, {}, filter.functionName, [filter.key],null,filter.method || 'post')

        .pipe(
          map((res: any) => {
            filter.optionsList = filter.respKey ? res.responseData[0][filter.respKey] : res;
            return filter;
          }),
          catchError((err) => {
            console.error(`Error fetching ${filter.key} options:`, err);
            filter.optionsList = [];
            return of(filter);
          })
        );
      apiObservables.push(obs);
    } else {
      filter.optionsList = filter.data;
      staticFilters.push(filter);
    }
  });

  // Set defaults for static filters first
  staticFilters.forEach(f => this.setDefaultSelection(f, false));

  if (apiObservables.length) {
    // Wait for all API filters to load, then set defaults and emit once
    forkJoin(apiObservables).subscribe((apiFilters) => {
      apiFilters.forEach(f => this.setDefaultSelection(f, false));
      this.emitSelections(); // emit only once after all defaults are set
    });
  } else {
    // No API filters, emit immediately
    this.emitSelections();
  }
}

// Update setDefaultSelection to optionally skip emit
public setDefaultSelection(filter: any, emit = true): void {
  if (filter.isMultiSelect) {
    this.selectedValues[filter.key] = ['All'];
  } else {
    const first = filter.optionsList?.[0];
    this.selectedValues[filter.key] = first;
  }
  if (emit) {
    this.emitSelections();
  }
}



  toggleAllSelection(filter: any) {
    if (filter.isMultiSelect) {
      if (
        this.selectedValues[filter.key]?.includes('All') ||
        this.selectedValues[filter.key]?.length === 0
      ) {
        this.selectedValues[filter.key] = ['All'];
      } else {
        this.selectedValues[filter.key] = [];
      }
    }
    this.emitSelections();
  }

  toggleSingleSelection(filter: any) {
    if (filter.isMultiSelect) {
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
    }

    this.emitSelections();
  }


    emitSelections(emit: boolean = true) {
      const formattedSelections: any = {};
      Object.keys(this.selectedValues).forEach((key) => {
        let value = this.selectedValues[key];

        // If it's an object with viewValue → flatten without it
        if (value && typeof value === 'object' && !Array.isArray(value) && 'viewValue' in value) {
          const { viewValue, ...rest } = value;
          Object.assign(formattedSelections, rest);
        } else {
          //  Normalize single select into an array
          if (value !== null && value !== undefined) {
            formattedSelections[key] = Array.isArray(value) ? value : [value];
          } else {
            formattedSelections[key] = [];
          }
        }
      });
      this.filterState.updateFilterSelection(formattedSelections, '');
    }
  }
