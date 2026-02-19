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
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    FormsModule,
  ],
  templateUrl: './custom-filter.component.html',
  styleUrl: './custom-filter.component.scss',
})
export class CustomFilterComponent {
  @Input() filters!: any;
  @Output() filtersChanged = new EventEmitter<any>();

  selectedValues: any = {};
  private resetSub!: Subscription;

  constructor(
    private configService: ConfigService,
    private filterState: GlobalService
  ) { }
  ngOnInit(): void {
    if (!this.filters?.content) return;

    this.resetSub = this.filterState.reset$.subscribe(() => {
      this.resetSelection();
    });

    const apiObservables: any[] = [];
    const staticFilters: any[] = [];

    this.filters.content.forEach((filter: any) => {
      if (filter.apiUrl && !filter.dependsOn) {
        const obs = this.configService

          .fetchData(filter.apiUrl, filter.functionName, {}, filter, filter.method || 'post')

          .pipe(
            map((res: any) => {
              filter.optionsList = filter.respKey
                ? res?.responseList?.[0]?.responseData?.[0][filter.respKey]
                : res;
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
    staticFilters.forEach((f) => this.setDefaultSelection(f, false));

    if (apiObservables.length) {
      // Wait for all API filters to load, then set defaults and emit once
      forkJoin(apiObservables).subscribe((apiFilters) => {
        apiFilters.forEach((f) => this.setDefaultSelection(f, false));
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

  private getExpandedParentValue(filterKey: string): any[] {
    const selected = this.selectedValues[filterKey];

    // If NOT All → return as-is
    if (!Array.isArray(selected) || !selected.includes('All')) {
      return Array.isArray(selected) ? selected : [selected];
    }

    // Expand "All" to all option values
    const filter = this.filters.content.find((f: any) => f.key === filterKey);
    if (!filter || !filter.optionsList) return [];

    return filter.optionsList.map((opt: any) =>
      typeof opt === 'object'
        ? opt.value ?? opt.id ?? opt.name ?? opt
        : opt
    );
  }

  public setDefaultSelection(filter: any, emit = true): void {
    // -------------------------------
    // APPLY DEFAULT SELECTION
    // -------------------------------
    if (filter.isMultiSelect) {
      if (filter.defaultValue) {
        this.selectedValues[filter.key] = Array.isArray(filter.defaultValue)
          ? filter.defaultValue
          : [filter.defaultValue];
      } else {
        this.selectedValues[filter.key] = ['All'];
      }
    } else {
      if (filter.defaultValue) {
        this.selectedValues[filter.key] = filter.defaultValue;
      } else if (filter.key === 'end_date') {
        this.selectedValues[filter.key] =
          filter.optionsList?.[filter.optionsList.length - 1] ?? null;
      } else {
        this.selectedValues[filter.key] =
          filter.optionsList?.[0] ?? null;
      }
    }

    // -------------------------------
    // TRIGGER DEPENDENT FILTERS
    // -------------------------------
    this.filters.content.forEach((f: any) => {
      if (f.dependsOn === filter.key) {
        const expandedParentValues = this.getExpandedParentValue(filter.key);

        const parentValueObj = {
          [filter.key]: expandedParentValues,
        };

        this.loadDependentFilter(f, parentValueObj);
      }
    });

    // -------------------------------
    // DATE VALIDATION
    // -------------------------------
    if (filter.key === 'start_date' || filter.key === 'end_date') {
      const startVal = this.selectedValues['start_date'];
      const endVal = this.selectedValues['end_date'];
      if (startVal && endVal) this.validateDateRange();
    }

    if (emit) this.emitSelections();
  }



  public isEndDateOptionDisabled(option: string): boolean {
    const startValue = this.selectedValues['start_date'];
    if (!startValue) return false;

    const startFilter = this.filters.content.find((f: { key: string; }) => f.key === 'start_date');
    const endFilter = this.filters.content.find((f: { key: string; }) => f.key === 'end_date');

    if (!startFilter || !endFilter) return false;

    const startComparable = this.getComparableValue(
      startValue,
      startFilter.valueType || startFilter.type
    );
    const optionComparable = this.getComparableValue(
      option,
      endFilter.valueType || endFilter.type
    );

    // Disable if option <= selected start
    return optionComparable <= startComparable;
  }


  public resetSelection(): void {
    if (!this.filters?.content) return;

    this.filters.content.forEach((filter: any) => {
      if (filter.isMultiSelect) {
        // If currently "All", keep "All", otherwise reset to first value
        const current = this.selectedValues[filter.key];
          if (filter.resetToDefaultOnReset) {
        this.setDefaultSelection(filter, false);
        return;
      }
        if (
          !current ||
          (Array.isArray(current) &&
            current.length === 1 &&
            current[0] === 'All')
        ) {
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
  private multiSelectDebounceTimer: any = null;
  handleSelectionChange(filter: any, clickedValue?: any) {
    if (filter.isMultiSelect) {

      // -------------------------
      // CLICKED "ALL"
      // -------------------------
      if (clickedValue === 'All') {
        if (
          this.selectedValues[filter.key]?.includes('All') ||
          this.selectedValues[filter.key]?.length === 0
        ) {
          if (filter.extraKeys?.length) {
            filter.extraKeys.forEach((key: string | number) => {
              this.selectedValues[key] = ['All'];
            });
          }
          this.selectedValues[filter.key] = ['All'];
        } else {
          this.selectedValues[filter.key] = [];
        }
      }

      // -------------------------
      // CLICKED INDIVIDUAL VALUE
      // -------------------------
      else {
        if (filter.extraKeys?.length) {
          filter.extraKeys.forEach((key: string) => {
            if (this.selectedValues[key]?.includes('All')) {
              delete this.selectedValues[key];
            }
          });
        }

        if (this.selectedValues[filter.key]?.includes('All')) {
          this.selectedValues[filter.key] =
            this.selectedValues[filter.key].filter((v: any) => v !== 'All');
        }

        if (
          this.selectedValues[filter.key]?.length === filter.optionsList.length ||
          this.selectedValues[filter.key]?.length === 0
        ) {
          if (filter.extraKeys?.length) {
            filter.extraKeys.forEach((key: string | number) => {
              this.selectedValues[key] = ['All'];
            });
          }
          this.selectedValues[filter.key] = ['All'];
        }
      }
    }

    // -------------------------
    // DEPENDENT FILTER RELOAD (DEBOUNCED)
    // -------------------------
    clearTimeout(this.multiSelectDebounceTimer);
    this.multiSelectDebounceTimer = setTimeout(() => {

      // EXPAND "ALL" HERE
      const parentValueObj = {
        [filter.key]: this.expandAllIfNeeded(filter),
      };

      this.filters.content.forEach((f: any) => {
        if (f.dependsOn === filter.key) {
          this.loadDependentFilter(f, parentValueObj);
        }
      });

      if (filter.key === 'start_date' || filter.key === 'end_date') {
        this.validateDateRange();
      }

      this.emitSelections();

    }, 200);
  }

  private expandAllIfNeeded(filter: any): any[] {
    const selected = this.selectedValues[filter.key];

    // Not multi-select or no All → normal behavior
    if (!filter.isMultiSelect || !Array.isArray(selected) || !selected.includes('All')) {
      return this.normalizeSelectedValues(selected);
    }

    // Expand "All" → all option values
    return filter.optionsList.map((opt: any) =>
      typeof opt === 'object'
        ? opt.value ?? opt.id ?? opt.name ?? opt
        : opt
    );
  }



  private validateDateRange() {
    const startKey = 'start_date';
    const endKey = 'end_date';

    const startFilter = this.filters.content.find((f: { key: string; }) => f.key === startKey);
    const endFilter = this.filters.content.find((f: { key: string; }) => f.key === endKey);

    const startValue = this.selectedValues[startKey];
    const endValue = this.selectedValues[endKey];

    if (!startValue || !endValue || !startFilter || !endFilter) return;

    const startComparable = this.getComparableValue(startValue, startFilter.valueType || startFilter.type);
    const endComparable = this.getComparableValue(endValue, endFilter.valueType || endFilter.type);

    if (startComparable > endComparable) {
      // Adjust end date only if necessary
      const newEnd = endFilter.optionsList?.find((opt: string) =>
        this.getComparableValue(opt, endFilter.valueType || endFilter.type) >= startComparable
      );

      if (newEnd) {
        this.selectedValues[endKey] = newEnd;
        console.warn('End Date adjusted to be after Start Date');
      }
    }
  }


  private getComparableValue(value: string, type: string): number {
    if (!value) return -1;

    if (type === 'quarter') {
      // Q12025 → 2025*10 + 1 = 20251 (sortable number)
      const match = value.match(/Q([1-4])(\d{4})/);
      if (match) {
        const quarter = parseInt(match[1], 10);
        const year = parseInt(match[2], 10);
        return year * 10 + quarter;
      }
      return -1;
    } else if (type === 'date') {
      return new Date(value).getTime(); // timestamp for comparison
    } else {
      return parseFloat(value) || -1; // fallback numeric
    }
  }


  private normalizeSelectedValues(selected: any): any[] {
    if (Array.isArray(selected)) {
      if (selected.length === 1 && selected[0] === 'All') {
        return ['All'];
      }
      return selected.map((item) =>
        typeof item === 'object'
          ? Object.keys(item)
            .filter((k) => k !== 'viewValue')
            .map((k) => item[k])[0]
          : item
      );
    } else if (selected && typeof selected === 'object') {
      const { viewValue, ...rest } = selected;
      return Object.values(rest);
    } else {
      return [selected];
    }
  }

  loadDependentFilter(filter: any, parentValue: any) {
    this.configService
      .fetchData(filter.apiUrl, filter.functionName, parentValue, filter, filter.method || 'post')
      .pipe(
        map((res: any) => {
          filter.optionsList = filter.respKey
            ? res?.responseList?.[0]?.responseData?.[0][filter.respKey]
            : res;
          return filter;
        }),
        catchError((err) => {
          console.error(`Error fetching ${filter.key} options:`, err);
          filter.optionsList = [];
          return of(filter);
        })
      )
      .subscribe((updatedFilter) => {
        const prevSelected = this.selectedValues[updatedFilter.key];

        // If it was "All" and is a multi-select → preserve it
        if (
          updatedFilter.isMultiSelect &&
          Array.isArray(prevSelected) &&
          prevSelected.includes('All')
        ) {
          this.selectedValues[updatedFilter.key] = ['All'];
          this.emitSelections();
          return;
        }

        // Build a list of comparable option values (normalize objects to primitive keys)
        const optionValues = updatedFilter.optionsList.map((opt: any) =>
          typeof opt === 'object'
            ? opt.value ?? opt.id ?? opt.name ?? opt
            : opt
        );

        let stillValid: any[] = [];

        if (Array.isArray(prevSelected)) {
          // MULTI select
          stillValid = prevSelected.filter((val: any) =>
            optionValues.includes(
              typeof val === 'object'
                ? val.value ?? val.id ?? val.name ?? val
                : val
            )
          );
        } else if (prevSelected != null) {
          // SINGLE select
          const normalizedPrev =
            typeof prevSelected === 'object'
              ? prevSelected.value ??
              prevSelected.id ??
              prevSelected.name ??
              prevSelected
              : prevSelected;

          if (optionValues.includes(normalizedPrev)) {
            stillValid = [prevSelected];
          }
        }

        if (stillValid.length > 0) {
          // Re-apply valid previous selection(s)
          this.selectedValues[updatedFilter.key] =
            updatedFilter.isMultiSelect ? stillValid : stillValid[0];
          this.emitSelections();
        } else {
          // Fallback to default logic
          this.setDefaultSelection(updatedFilter);
        }
      });
  }

  emitSelections() {
    const formattedSelections: any = {};

    Object.keys(this.selectedValues).forEach((key) => {
      const value = this.selectedValues[key];

      // -------------------------------
      // CASE 1: ["All"] → emit ALL values
      // -------------------------------
      if (Array.isArray(value) && value.length === 1 && value[0] === 'All') {
        const filter = this.filters.content.find((f: any) => f.key === key);
        if (!filter) return;

        const merged: any = {};

        filter.optionsList?.forEach((opt: any) => {
          if (opt && typeof opt === 'object') {
            const { viewValue, ...rest } = opt;

            if (Object.keys(rest).length > 0) {
              Object.keys(rest).forEach((innerKey) => {
                if (!merged[innerKey]) merged[innerKey] = [];
                merged[innerKey].push(...(Array.isArray(rest[innerKey]) ? rest[innerKey] : [rest[innerKey]]));
              });
            } else if (viewValue != null) {
              if (!merged[key]) merged[key] = [];
              merged[key].push(viewValue);
            }
          } else {
            if (!merged[key]) merged[key] = [];
            merged[key].push(opt);
          }
        });

        Object.keys(merged).forEach((k) => {
          formattedSelections[k] = Array.from(new Set(merged[k]));
        });

        return;
      }

      // -------------------------------
      // CASE 2: MULTI-SELECT
      // -------------------------------
      if (Array.isArray(value)) {
        const merged: any = {};

        value.forEach((item) => {
          if (item && typeof item === 'object') {
            const { viewValue, ...rest } = item;

            if (Object.keys(rest).length > 0) {
              Object.keys(rest).forEach((innerKey) => {
                if (!merged[innerKey]) merged[innerKey] = [];
                merged[innerKey].push(...(Array.isArray(rest[innerKey]) ? rest[innerKey] : [rest[innerKey]]));
              });
            } else if (viewValue != null) {
              if (!merged[key]) merged[key] = [];
              merged[key].push(viewValue);
            }
          } else {
            if (!merged[key]) merged[key] = [];
            merged[key].push(item);
          }
        });

        Object.keys(merged).forEach((k) => {
          formattedSelections[k] = Array.from(new Set(merged[k]));
        });

        return;
      }

      // -------------------------------
      // CASE 3: SINGLE-SELECT OBJECT
      // -------------------------------
      if (value && typeof value === 'object') {
        const { viewValue, ...rest } = value;

        if (Object.keys(rest).length > 0) {
          Object.keys(rest).forEach((innerKey) => {
            formattedSelections[innerKey] = Array.isArray(rest[innerKey])
              ? rest[innerKey]
              : [rest[innerKey]];
          });
        } else if (viewValue != null) {
          formattedSelections[key] = [viewValue];
        }

        return;
      }

      // -------------------------------
      // CASE 4: SINGLE-SELECT PRIMITIVE
      // -------------------------------
      if (value != null) {
        formattedSelections[key] = [value];
      }
    });

    this.filterState.updateFilterSelection(formattedSelections, '');
  }


}