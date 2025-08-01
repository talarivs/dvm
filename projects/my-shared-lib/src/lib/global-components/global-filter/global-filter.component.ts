import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import {
  FormsModule,
  ReactiveFormsModule,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ConfigService } from '../../shared-services/config.service';
import { HttpClient } from '@angular/common/http';
import { GlobalDropdownComponent } from '../global-dropdown/global-dropdown.component';
import { MatSliderComponent } from '../mat-slider/mat-slider.component';
import {
  debounceTime,
  distinctUntilChanged,
  elementAt,
  OperatorFunction,
  startWith,
} from 'rxjs';
import { MatIcon } from '@angular/material/icon';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-global-filter',
  standalone: true,
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatSelectModule,
    FormsModule,
    ReactiveFormsModule,
    GlobalDropdownComponent,
    MatSliderComponent,
    MatIcon,
    ButtonComponent,
  ],
  templateUrl: './global-filter.component.html',
  styleUrl: './global-filter.component.scss',
})
export class GlobalFilterComponent {
  @Input() config!: any;
  filters: any[] = [];
  options: any = {};
  filterForm: FormGroup = new FormGroup({});
  selectedKey: string = '';
  private defaultAppliedKeys = new Set<string>();
  private autoPatchedKeys = new Set<string>();

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const { apiUrl } = this.config;
    this.filters = this.config?.content || [];
    const queryParams = this.route?.snapshot?.queryParams;

    this.filters.forEach((item: any) => {
      this.filterForm.addControl(item?.key, new FormControl(null));
    });

    //  Pre-fetch all static filters and apply defaults
    this.filters.forEach((filter, index) => {
      if (filter?.options === 'data' && filter?.apiUrl?.startsWith('assets/')) {
        this.http.get(filter?.apiUrl).subscribe((staticRes: any) => {
          const options = staticRes?.data || [];
          this.filters[index].optionsList = options;
          this.options[filter?.key] = options;

          const control = this.filterForm.get(filter?.key);
          const hasQueryParam = !!queryParams?.[filter?.key];
          const currentVal = control?.value;
          const isEmptyValue =
            currentVal === null ||
            (Array.isArray(currentVal) && currentVal.length === 0);

          const shouldApplyDefault =
            !hasQueryParam &&
            isEmptyValue &&
            options.length > 0 &&
            filter?.isfirstOptionDefault;

          if (shouldApplyDefault) {
            const defaultValue = filter?.isMultiSelect
              ? [options[0]]
              : options[0];
            control?.setValue(defaultValue, { emitEvent: false });
            this.autoPatchedKeys.add(filter?.key);
          }
        });
      }
    });

    // Listen to valueChanges AFTER local dropdowns are pre-loaded
    let valueChange$ = this.filterForm.valueChanges.pipe(
      debounceTime(200), // avoid back-to-back calls
      distinctUntilChanged(
        (prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)
      )
    );

    this.filterForm.get('customer_spec')?.valueChanges.subscribe((val) => {
      if (val !== null && val !== undefined && val !== '') {
        this.autoPatchedKeys.delete('customer_spec');
      }
    });
    console.log(Object.keys(queryParams)?.length);
    if (!Object.keys(queryParams)?.length) {
      valueChange$ = this.filterForm.valueChanges.pipe(
        startWith(this.filterForm.value),
        debounceTime(200), // avoid back-to-back calls
        distinctUntilChanged(
          (prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)
        )
      );
    }
    valueChange$
      .subscribe((val) => {
        const payload = {
          filter: {
            where: this.getWhereCondition(),
            join: {},
            orderBy: {},
          },
        };

        this.configService
          .getDropdownOptions(apiUrl, payload)
          .subscribe((res) => {
            this.filters = this.filters.map((filter: any) => {
              if (res.hasOwnProperty(filter.key)) {
                const options = res[filter.key];

                const control = this.filterForm.get(filter.key);
                const hasQueryParam = !!queryParams?.[filter.key];
                const currentVal = control?.value;

            // Always auto-select first for customer_spec
            if (filter?.key === 'customer_spec' && options?.length > 0 && !!filter?.isfirstOptionDefault) {
              const currentVal = control?.value;
              const isEmptyValue =
                currentVal === null ||
                (Array.isArray(currentVal) && currentVal.length === 0) ||
                currentVal === '';

              if (isEmptyValue || this.autoPatchedKeys.has(filter?.key)) {
                const defaultValue = filter.isMultiSelect
                  ? [options[0]]
                  : options[0];
                control?.setValue(defaultValue, { emitEvent: false });
                this.autoPatchedKeys.add(filter?.key);
              }
            } else {
              // Default logic for other filters (only once)
                const isEmptyValue =
                  currentVal === null ||
                  (Array.isArray(currentVal) && currentVal?.length === 0);

                if (
                  !!filter?.isfirstOptionDefault &&
                  !hasQueryParam &&
                  isEmptyValue &&
                  options?.length > 0 &&
                  !this.defaultAppliedKeys.has(filter?.key)
                ) {
                  const defaultOption = filter?.isMultiSelect
                    ? [options[0]]
                    : options[0];
                  control?.setValue(defaultOption, { emitEvent: false });
                  this.defaultAppliedKeys.add(filter?.key);
                  this.autoPatchedKeys.add(filter?.key);

                }
                }
                // else if (
                //       Array.isArray(options) &&
                //       options?.length === 1 &&
                //       !hasQueryParam &&
                //       isEmptyValue &&
                //       !this.defaultAppliedKeys.has(filter.key)
                //     ) {
                //       const defaultValue = filter?.isMultiSelect
                //         ? [options[0]]
                //         : options[0];
                //       control?.setValue(defaultValue, { emitEvent: false });
                //       this.defaultAppliedKeys.add(filter?.key);
                //     }

                return {
                  ...filter,
                  optionsList: options,
                };
              }
              return filter;
            });

        // Update shared options
            if (!!res) {
              Object.entries(res).forEach(([key, value]) => {
                if (this.globalFilterService.activeFilter !== key) {
                  this.options[key] = value;
                }
              });
            }
          });
      });

    // Map query params  to form keys
    const paramKeyToFormKeyMap: { [key: string]: string } = {
      customerSpec: 'customer_spec',
    };

    if (!!Object.keys(queryParams)?.length) {
      Object.keys(queryParams).forEach((paramKey) => {
        const formKey = paramKeyToFormKeyMap[paramKey];
        const rawValue = queryParams[paramKey];

        if (formKey && this.filterForm.contains(formKey)) {
          const isMultiSelect = this.config.content.find(
            (f: any) => f.key === formKey
          )?.isMultiSelect;

          const valueArray = Array.isArray(rawValue)
            ? rawValue
            : typeof rawValue === 'string' && rawValue.includes(',')
            ? rawValue.split(',').map(decodeURIComponent)
            : isMultiSelect
            ? [rawValue]
            : rawValue;

          const patchValue = valueArray;

          this.filterForm.patchValue(
            {
              [formKey]: patchValue,
            },
            { emitEvent: true }
          );
          // this.globalFilterService.activeFilter = formKey;
          this.globalFilterService.updateFilterSelection(
            formKey,
            patchValue,
            this.filters?.find((elm: any) => elm.key === formKey)?.isQueryParam ||
              false
          );
        }
      });
    } else {
      setTimeout(() => {
        this.globalFilterService.initialTrigger();
      }, 200);
    }
  }

  private getWhereCondition(): any[] {
    const currentPath = this.router.url.split('?')[0]; // Remove query params
    const dashboardName = currentPath.startsWith('/')
      ? currentPath.substring(1)
      : currentPath;

    let staticFilters: any[] = [];

    // Apply filters based on dashboard
    if (dashboardName === 'customer-overview') {
      staticFilters = [
        {
          attributeName: 'customer_name',
          operator: '!=',
          attributeValues: ['NA'],
          logicalOperator: 'AND',
        },
      ];
    } else if (dashboardName !== 'opportunity-overview') {
      staticFilters = [
        {
          attributeName: 'customer_name',
          operator: '!=',
          attributeValues: ['NA'],
          logicalOperator: 'AND',
        },
        {
          attributeName: 'latest_shop_order_flag',
          operator: '=',
          attributeValues: [true],
          logicalOperator: 'AND',
        },
      ];
    }

    // Dynamic form filters
    const dynamicFilters = this.config?.content
      .filter((elm: any) => {
        const val = this.filterForm.value[elm.key];
        const isAutoPatchedPricingStrategy =  elm?.key === 'pricing_strategy' && this.autoPatchedKeys.has(elm.key);
        return (val !== null && val !== undefined && !elm?.isQueryParam && !isAutoPatchedPricingStrategy);
      })
      .map((elm: any) => {
        const rawVal = this.filterForm.value[elm.key];
        const values = Array.isArray(rawVal)
          ? rawVal.filter((v: any) => v !== null)
          : [rawVal];

        // Skip filters with empty values
        if (!values?.length || values.every((v) => v === null || v === '')) {
             // ALSO delete from GlobalFilterService requestParams to avoid stale state
           this.globalFilterService.resetFilterSelection(elm.key);
          return null;
        }

        return {
          attributeName: elm?.key,
          operator: values?.length > 1 ? 'IN' : '=',
          attributeValues: values,
          logicalOperator: 'AND',
        };
      })
      .filter(Boolean); // Remove nulls from the result

    // Handle logicalOperator chaining
    if (dynamicFilters.length > 0) {
      dynamicFilters[dynamicFilters.length - 1].logicalOperator = '';
      if (staticFilters.length > 0)
        staticFilters[staticFilters.length - 1].logicalOperator = 'AND';
    } else {
      if (staticFilters.length > 0)
        staticFilters[staticFilters.length - 1].logicalOperator = '';
    }

    return [...staticFilters, ...dynamicFilters];
  }

  resetButton() {
    this.filterForm.reset();
    this.selectedKey = '';
    this.autoPatchedKeys.clear();

    // Reset GlobalFilterService state
    const defaultFilters = {
      queryParams: {},
      requestParams: {},
      widgetId: null
    };

    // Notify subscribers (like charts and stat cards) of the reset
    this.globalFilterService.updateAllFilters(defaultFilters);
  }
  onButtonSelectionChange(key: string) {
    this.selectedKey = key;
  }
}