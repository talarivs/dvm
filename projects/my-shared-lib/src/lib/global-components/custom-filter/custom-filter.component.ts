import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalService } from '../../shared-services/global.service';
import { map, catchError, of, forkJoin, Subscription } from 'rxjs';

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
  private resetSub!: Subscription;

  constructor(private configService: ConfigService, private filterState: GlobalService,
  ) { }
  ngOnInit(): void {
    if (!this.filters?.content) return;

    this.resetSub = this.filterState.reset$.subscribe(() => {
      console.log('subscribe');
      this.resetSelection();
    });

    const apiObservables: any[] = [];
    const staticFilters: any[] = [];

    this.filters.content.forEach((filter: any) => {
      if (filter.apiUrl) {
        const data = {
          functionName: filter.functionName,
          attributeNames: [filter.key],
        }
        const obs = this.configService

          .getApi(filter.apiUrl, {}, data, filter.method || 'post')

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
  ngOnDestroy() {
    this.resetSub.unsubscribe();
  }
  public setDefaultSelection(filter: any, emit = true): void {
    // Set default value
    if (filter.isMultiSelect) {
      this.selectedValues[filter.key] = ['All'];
    } else {
      const first = filter.optionsList?.[0];
      this.selectedValues[filter.key] = first;
    }

    // Trigger dependent filters after parent value is set
    this.filters.content.forEach((f: any) => {
      if (f.dependsOn === filter.key) {
        const parentValueObj = {
          [filter.key]: Array.isArray(this.selectedValues[filter.key])
            ? this.selectedValues[filter.key]
            : [this.selectedValues[filter.key]]
        };
        this.loadDependentFilter(f, parentValueObj);
      }
    });

    if (emit) {
      this.emitSelections();
    }
  }

public resetSelection(): void {
  if (!this.filters?.content) return;

  this.filters.content.forEach((filter: any) => {
    if (filter.isMultiSelect) {
      // If currently "All", keep "All", otherwise reset to first value
      const current = this.selectedValues[filter.key];
      if (!current || (Array.isArray(current) && current.length === 1 && current[0] === 'All')) {
        this.selectedValues[filter.key] = ['All'];
      } else {
        this.setDefaultSelection(filter, false); // reset to first option
      }
    } else {
      this.setDefaultSelection(filter, false); // single-select reset
    }
  });

  this.emitSelections(); // emit all selections once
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
  onFilterChange(changedFilter: any) {
    // Prepare parent value as object with array
    const parentValueObj = {
      [changedFilter.key]: Array.isArray(this.selectedValues[changedFilter.key])
        ? this.selectedValues[changedFilter.key]
        : [this.selectedValues[changedFilter.key]]
    };

    // If other filters depend on this filter, reload them
    this.filters.content.forEach((f: any) => {
      if (f.dependsOn === changedFilter.key) {
        this.loadDependentFilter(f, parentValueObj);
      }
    });

    this.emitSelections();
  }

  loadDependentFilter(filter: any, parentValue: any) {
    const data = {
      functionName: filter.functionName,
      attributeNames: [filter.key],
    };
    console.log('parentvalue',parentValue)
    this.configService
      .getApi(filter.apiUrl, parentValue, data, filter.method || 'post')
      .pipe(
        map((res: any) => {
          filter.optionsList = filter.respKey
            ? res.responseData[0][filter.respKey]
            : res;
          return filter;
        }),
        catchError((err) => {
          console.error(`Error fetching ${filter.key} options:`, err);
          filter.optionsList = [];
          return of(filter);
        })
      )
      .subscribe(() => {
        // Set default for the dependent filter after loading
        this.setDefaultSelection(filter);
      });
  }

emitSelections(emit: boolean = true) {
  const formattedSelections: any = {};

  Object.keys(this.selectedValues).forEach((key) => {
    const value = this.selectedValues[key];

    //  If it's already ["All"], pass it as-is
    if (Array.isArray(value) && value.length === 1 && value[0] === "All") {
      formattedSelections[key] = value;
      return;
    }

    if (Array.isArray(value)) {
      // MULTI-SELECT: array of objects
      const collected: any[] = [];

      value.forEach(item => {
        if (item && typeof item === 'object') {
          Object.keys(item).forEach(k => {
            if (k !== 'viewValue') collected.push(item[k]);
          });
        }
      });

      formattedSelections[key] = collected;

    } else if (value && typeof value === 'object') {
      // SINGLE-SELECT: object
      const { viewValue, ...rest } = value;

      if (Object.keys(rest).length > 0) {
        // Object has other keys → emit them separately
        Object.keys(rest).forEach(innerKey => {
          const innerVal = rest[innerKey];
          formattedSelections[innerKey] = Array.isArray(innerVal)
            ? innerVal
            : [innerVal];
        });
      } else if (viewValue != null) {
        // Only viewValue exists
        formattedSelections[key] = [viewValue];
      } else {
        // Empty object → fallback to "All"
        formattedSelections[key] = ["All"];
      }

    } else {
      // SINGLE-SELECT: primitive value
      formattedSelections[key] = value != null ? [value] : ["All"];
    }
  });
  this.filterState.updateFilterSelection(formattedSelections, '');
}


}
