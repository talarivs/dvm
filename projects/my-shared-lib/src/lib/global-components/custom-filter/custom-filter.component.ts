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
  /** Filters config: { content: [...] } */
  @Input() filters!: any;

  /** Optional page config if you want us to auto-detect flag from widgets too */
  @Input() pageContent?: any;

  @Output() filtersChanged = new EventEmitter<any>();

  /** Parent can explicitly force the new behavior; otherwise we auto-detect from config */
  @Input() setfutureexpectations = false;



  /** New: drilldown (only used when setfutureexpectations = true) */


  selectedValues: any = {};
  private resetSub!: Subscription;

  /** Key remaps used by the new mode only */
  private readonly apiKeyMap: Record<string, string> = {
    productPlatform: 'product_platform',
    productCategory: 'product_category',
    quarterYear: 'quarter_year',
    final_em: 'product_category',
    cleaned_vertical: 'product_platform',
  };
  private toApiKey(k: string) { return this.apiKeyMap[k] ?? k; }


 drilldownApiUrl?: string;
  drilldownFunctionName?: string;
  drilldownVersion?: string;

  // (kept for completeness)
  // private readonly drilldownVersion = '1.0';
  // private readonly drilldownEntity = 'phi';
  // private readonly drilldownAttributeNames = [
  //   'uuid',
  //   'product_id',
  //   'product_platform',
  //   'quarter_year',
  //   'expected_drill_down_tree',
  //   'actual_drill_down_tree',
  //   'time',
  // ];

  constructor(
    private configService: ConfigService,
    private filterState: GlobalService,
    private http: HttpClient
  ) {}

  // ---------- Flag derivation ----------
  /** Decide whether to enable the new behavior */
  private resolveSetFutureExpectations(): boolean {
    // 1) Explicit parent override wins if TRUE
    if (this.setfutureexpectations === true) {
      return true;
    }

    // 2) From filters root
    const fromFiltersRoot = !!this.filters?.SetFutureExpectations;

    // 3) From any item in filters.content[]
    if (Array.isArray(this.filters?.content)) {
  const apiObj = this.filters.content.find((x: any) => x?.drilldownApiUrl !== undefined);
  const fnObj = this.filters.content.find((x: any) => x?.drilldownFunctionName !== undefined);
  const verObj = this.filters.content.find((x: any) => x?.drilldownVersion !== undefined);

  this.drilldownApiUrl = apiObj ? apiObj.drilldownApiUrl : undefined;
  this.drilldownFunctionName = fnObj ? fnObj.drilldownFunctionName : undefined;
  this.drilldownVersion = verObj ? verObj.drilldownVersion : undefined;
}

    
    const fromFiltersContent =
      Array.isArray(this.filters?.content) &&
      this.filters.content.some((x: any) => x?.SetFutureExpectations === true);
      

    // 4) From pageContent widgets (optional input)
    const fromPageContent =
      Array.isArray(this.pageContent) &&
      this.pageContent.some((row: any) =>
        Array.isArray(row?.columns) &&
        row.columns.some((w: any) => w?.SetFutureExpectations === true)
      );

    return fromFiltersRoot || fromFiltersContent || fromPageContent || false;
  }

  ngOnInit(): void {
    if (!this.filters?.content) return;


    // Auto-detect the flag from config if parent didn't explicitly set it to true
    this.setfutureexpectations = this.resolveSetFutureExpectations();

    this.resetSub = this.filterState.reset$.subscribe(() => {
      this.resetSelection();
    });

    const apiObservables: any[] = [];
    const staticFilters: any[] = [];

    this.filters.content.forEach((filter: any) => {
      if (filter.apiUrl && !filter.dependsOn) {
        const obs = this.configService
          .getApi(filter.apiUrl, filter.functionName, {}, filter, filter.method || 'post')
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

  public setDefaultSelection(filter: any, emit = true): void {
    // Case 1: Multi-select
    if (filter.isMultiSelect) {
      if (filter.defaultValue) {
        // Ensure array type for multi-select
        this.selectedValues[filter.key] = Array.isArray(filter.defaultValue)
          ? filter.defaultValue
          : [filter.defaultValue];
      } else {
        this.selectedValues[filter.key] = ['All'];
      }
    }
    // Case 2: Single-select
    else {
      if (filter.defaultValue) {
        this.selectedValues[filter.key] = filter.defaultValue;
      } else if (filter.key === 'end_date') {
        // Default to last option for End Date
        const last = filter.optionsList?.[filter.optionsList.length - 1];
        this.selectedValues[filter.key] = last ?? null;
      } else {
        // Default to first option for everything else
        const first = filter.optionsList?.[0];
        this.selectedValues[filter.key] = first ?? null;
      }
    }

    // Trigger dependent filters
    this.filters.content.forEach((f: any) => {
      if (f.dependsOn === filter.key) {
        const parentValueObj = {
          [filter.key]: this.getNormalizerForDeps(this.selectedValues[filter.key]),
        };
        this.loadDependentFilter(f, parentValueObj);
      }
    });

    // Validate start/end dates if both exist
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

    console.log("insde custom filter" , this.drilldownApiUrl)

    this.filters.content.forEach((filter: any) => {
      if (filter.isMultiSelect) {
        // If currently "All", keep "All", otherwise reset to first value
        const current = this.selectedValues[filter.key];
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
        this.setDefaultSelection(filter, false);
      }
    });

    this.emitSelections();
  }

  /** Always prefer viewValue as the emitted value. */
  private extractOptionValue(opt: any): string | number | null {
    if (opt == null) return null;
    if (typeof opt === 'string' || typeof opt === 'number') return opt;
    if (opt.viewValue != null && (typeof opt.viewValue === 'string' || typeof opt.viewValue === 'number')) {
      return opt.viewValue;
    }
    const candidates = ['value', 'id', 'code', 'name', 'label'];
    for (const key of candidates) {
      if (opt[key] != null && (typeof opt[key] === 'string' || typeof opt[key] === 'number')) {
        return opt[key];
      }
    }
    return null;
  }

  /** New-mode helper: normalize to primitives and UPPERCASE strings (except 'All'). */
  private normalizeToPrimitiveListNew(selected: any): Array<string | number> {
    const toCaps = (v: string | number | null): string | number | null => {
      if (v === null || v === undefined) return null;
      if (typeof v === 'number') return v;
      if (v === 'All') return v;
      return v.toUpperCase();
    };

    if (Array.isArray(selected)) {
      if (selected.length === 1 && selected[0] === 'All') return [];
      return selected
        .map(item => this.extractOptionValue(item))
        .map(v => toCaps(v))
        .filter((v): v is string | number => v !== null);
    }

    if (selected && typeof selected === 'object') {
      const v = this.extractOptionValue(selected);
      const out = toCaps(v);
      return out == null ? [] : [out];
    }

    if (selected == null) return [];
    const out = toCaps(selected);
    return out == null ? [] : [out];
  }

  /** Legacy helper: original normalization used for dependent filters */
  private normalizeSelectedValuesLegacy(selected: any): any[] {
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

  /** Which normalizer to use for parent→child dependency calls */
  private getNormalizerForDeps(selected: any): any[] {
    return this.setfutureexpectations
      ? this.normalizeToPrimitiveListNew(selected)
      : this.normalizeSelectedValuesLegacy(selected);
  }

  handleSelectionChange(filter: any, clickedValue?: any) {
    if (filter.isMultiSelect) {
      // Handle clicking "All"
      if (clickedValue === 'All') {
        if (
          this.selectedValues[filter.key]?.includes('All') ||
          this.selectedValues[filter.key]?.length === 0
        ) {
          this.selectedValues[filter.key] = ['All'];
        } else {
          this.selectedValues[filter.key] = [];
        }
      } else {
        // Handle clicking an individual option
        if (this.selectedValues[filter.key]?.includes('All')) {
          this.selectedValues[filter.key] = this.selectedValues[
            filter.key
          ].filter((val: string) => val !== 'All');
        }
        if (
          this.selectedValues[filter.key]?.length ===
          filter.optionsList.length ||
          this.selectedValues[filter.key]?.length === 0
        ) {
          this.selectedValues[filter.key] = ['All'];
        }
      }
    }

    //  Dependent filters reload
    const parentValueObj = {
      [filter.key]: this.getNormalizerForDeps(this.selectedValues[filter.key]),
    };

    this.filters.content.forEach((f: any) => {
      if (f.dependsOn === filter.key) {
        this.loadDependentFilter(f, parentValueObj);
      }
    });

    // **Validate Start/End date whenever selection changes**
    if (filter.key === 'start_date' || filter.key === 'end_date') {
      this.validateDateRange();
    }

    this.emitSelections();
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
      .getApi(filter.apiUrl, filter.functionName, parentValue, filter, filter.method || 'post')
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


  // ---------- New-mode (drilldown) helpers ----------

  private buildWhereFromSelections(selections: Record<string, string[]>) {
    const pairs = Object.entries(selections)
      .filter(([, vals]) => Array.isArray(vals) && !(vals.length === 1 && vals[0] === 'All'))
      .map(([k, vals]) => [this.toApiKey(k), vals] as const);

    const last = pairs.length - 1;
    return pairs.map(([attributeName, attributeValue], idx) => ({
      attributeName,
      operator: 'IN' as const,
      attributeValue,
      logicalOperator: idx < last ? 'AND' : '',
    }));
  }

  private postDrilldownPayload(formattedSelections: Record<string, string[]>): void {
    const where = this.buildWhereFromSelections(formattedSelections);
    const attributeNames = Array.from(new Set(where.map(w => w.attributeName)));

    const requestDataOverride = {
      filter: {
        attributeNames,
        where,
        join: {},
        orderBy: {},
        entity: 'phe',
      },
    };

    // Debug
    console.log('[drilldown] where:', where);
    console.log('[drilldown] payload:', {
      functionName: this.filters.drilldownFunctionName,
      version: this.filters.drilldownVersion,
      requestData: requestDataOverride,
    });


    // Using getApi2 because your service exposes requestDataOverride there
    this.configService.getApi2(
      
      this.drilldownApiUrl ?? '',
      {},
      {
        functionName: this.drilldownFunctionName,
        requestDataOverride,
      },
      'post'
    ).subscribe({
      next: (res) => {
        console.log('[drilldown] response inside custom filter :', res);
         const dataForTree = res?.responseData ?? res; // adjust if your API wraps data
         console.log('Data for tree:  inside custom filter', dataForTree);
      this.configService.setDrilldownData(dataForTree);
      this.configService.setDrilldownTitle('');
        this.filtersChanged.emit({ payload: requestDataOverride, response: res });
      },
      error: (err) => console.error('Drilldown API error:', err),
    });
  }

  // ---------- Emission ----------

  /** Dispatcher: choose legacy or new flow */
  emitSelections() {
    if (this.setfutureexpectations) {
      this.emitSelectionsNew();
    } else {
      this.emitSelectionsLegacy();
    }
  }

  /** Legacy emission: your original behavior */
  private emitSelectionsLegacy() {
    const formattedSelections: any = {};

    Object.keys(this.selectedValues).forEach((key) => {
      const value = this.selectedValues[key];

      //  If it's already ["All"], pass it as-is
      if (Array.isArray(value) && value.length === 1 && value[0] === 'All') {
        formattedSelections[key] = value;
        return;
      }

      if (Array.isArray(value)) {
        const collected: any[] = [];

        value.forEach((item) => {
          if (item && typeof item === 'object') {
            Object.keys(item).forEach((k) => {
              if (k !== 'viewValue') collected.push(item[k]);
            });
          } else if (typeof item === 'string') {
            collected.push(item); // <-- handle plain strings like "O&G"
          }
        });

        formattedSelections[key] = collected;
      } else if (value && typeof value === 'object') {
        // SINGLE-SELECT: object
        const { viewValue, ...rest } = value;

        if (Object.keys(rest).length > 0) {
          // Object has other keys → emit them separately
          Object.keys(rest).forEach((innerKey) => {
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
          formattedSelections[key] = ['All'];
        }
      } else {
        // SINGLE-SELECT: primitive value
        formattedSelections[key] = value != null ? [value] : ['All'];
      }
    });
    this.filterState.updateFilterSelection(formattedSelections, '');
    // No drilldown post in legacy mode
  }

  /** New emission: uppercase + drilldown posting */
  private emitSelectionsNew() {
    // 1) Global state: keep ["All"], uppercase real strings
    const forGlobal: Record<string, string[]> = {};
    Object.keys(this.selectedValues).forEach((key) => {
      const list = this.normalizeToPrimitiveListNew(this.selectedValues[key]);
      const out = list.map(v => typeof v === 'number' ? String(v) : v);
      forGlobal[key] = out.length ? out as string[] : ['All'];
    });
    // this.filterState.updateFilterSelection(forGlobal, '');

    // 2) Drilldown: strip ["All"]
    // const forWhere: Record<string, string[]> = {};
    // Object.entries(forGlobal).forEach(([k, vals]) => {
    //   if (!(vals.length === 1 && vals[0] === 'All')) forWhere[k] = vals;
    // });

    this.filterState.updateFilterSelection(forGlobal, '');
    const forWhere: Record<string, string[]> = {};
    Object.entries(forGlobal).forEach(([k, vals]) => {
      if (!(vals.length === 1 && vals[0] === 'All')) forWhere[k] = vals;
    });

this.configService.setSfeMetaFromSelections(forWhere);
this.postDrilldownPayload(forWhere);
    
  }
}

