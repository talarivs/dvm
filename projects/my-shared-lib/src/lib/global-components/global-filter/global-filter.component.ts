import { CommonModule } from '@angular/common';
import { Component, Input, QueryList, ViewChildren } from '@angular/core';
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
import saveAs from 'file-saver';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { FilterDialogComponent } from '../filter-dialog/filter-dialog.component';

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
    MatDialogModule,
  ],
  templateUrl: './global-filter.component.html',
  styleUrl: './global-filter.component.scss',
})
export class GlobalFilterComponent {
  @Input() config!: any;
  filters!: any[];
  options: any = {};
  filterForm: FormGroup = new FormGroup({});
  selectedKey: string = '';
  private defaultAppliedKeys = new Set<string>();
  private manualSelection: Set<string> = new Set();
  private autoPatchedKeys = new Set<string>();
  @ViewChildren(MatSliderComponent) sliders!: QueryList<MatSliderComponent>;
  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    private route: ActivatedRoute,

    private router: Router,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.globalFilterService.filter$.subscribe(filters => {
      const queryParams = filters.queryParams || {};
      const requestParams = filters.requestParams || {};
      const isReset = Object.keys(queryParams).length === 0 && Object.keys(requestParams).length === 0;
      if (isReset) {
          this.filterForm.reset({}, { emitEvent: false });
          this.selectedKey = '';
          this.autoPatchedKeys.clear();
          this.manualSelection.clear();
      }
    });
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
            !this.defaultAppliedKeys.has(filter.key) &&
            filter?.isfirstOptionDefault;

          if (shouldApplyDefault) {
            const defaultValue = filter.isMultiSelect
              ? [options[0]]
              : options[0];
            control?.setValue(defaultValue, { emitEvent: false });
            this.defaultAppliedKeys.add(filter?.key);
          }
        });
      }
    });

    // Listen to valueChanges AFTER local dropdowns are pre-loaded
    let valueChange$ = this.filterForm.valueChanges.pipe(
      debounceTime(0), // avoid back-to-back calls
      distinctUntilChanged(
        (prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)
      )
    );

    //  handling for customer_spec change on manual selection
    this.filterForm.get('customer_spec')?.valueChanges.subscribe((val) => {
      if (val !== null && val !== undefined && val !== '') {
        //  this.manualSelection.add('customer_spec');
        this.autoPatchedKeys.delete('customer_spec');
      }
    });
    //  handling for customer_name change on manual selection
    this.filterForm.get('customer_name')?.valueChanges.subscribe((val) => {
      if (val !== null && val !== undefined && val !== '') {
        this.autoPatchedKeys.delete('customer_name');
      }
    });

    // If no queryParams, auto-trigger with startWith
    if (!Object.keys(queryParams)?.length) {
      valueChange$ = this.filterForm.valueChanges.pipe(
        startWith(this.filterForm.value),
        debounceTime(200), // avoid back-to-back calls
      );
    }
   

   valueChange$.subscribe((val) => {
  // Always generate query params from form
  const queryParams = this.getQueryParams();

  //  Update URL
  this.router.navigate([], {
    relativeTo: this.route,
    queryParams,
    queryParamsHandling: 'merge',
  });

  // Call API with query params only
  this.configService
    .getDropdownOptions(apiUrl, queryParams) // << payload removed
    .subscribe((res) => {
      this.filters = this.filters.map((filter: any) => {
        if (res.hasOwnProperty(filter.key)) {
          const options = res[filter.key];

          const control = this.filterForm.get(filter.key);
          const currentVal = control?.value;


          const isEmptyValue =
            currentVal === null ||
            (Array.isArray(currentVal) && currentVal?.length === 0);

          //  Apply default if required
          if (options?.length > 0 && !!filter?.isfirstOptionDefault) {
            if (isEmptyValue || this.autoPatchedKeys.has(filter?.key)) {
              const defaultValue = filter.isMultiSelect ? [options[0]] : options[0];
              control?.setValue(defaultValue, { emitEvent: true });

              this.globalFilterService.updateFilterSelection(
                filter?.key,
                defaultValue,
                this.filters?.find((elm: any) => elm.key === filter?.key)?.isQueryParam || false
              );
              this.autoPatchedKeys.add(filter?.key);
            }

            // Special case for customer_spec
            if (
              options?.length &&
              !this.autoPatchedKeys.has('customer_spec') &&
              !!queryParams?.[filter?.key]
            ) {
              this.globalFilterService.updateFilterSelection(
                filter.key,
                currentVal,
                this.filters.find((elm: any) => elm.key === filter.key)?.isQueryParam || false
              );
              this.autoPatchedKeys.add('customer_spec');
            }
          }

          return {
            ...filter,
            optionsList: options,
          };
        }
        return filter;

      });

      // Update local options store
      if (!!res) {
        Object.entries(res).forEach(([key, value]) => {
          if (this.globalFilterService.activeFilter !== key) {
            this.options[key] = value;
          }
        });
      }
    });
});



    //  Handle query param
    const paramKeyToFormKeyMap: { [key: string]: string } = {
      customer_spec: 'customer_spec',

      workflowName: 'workflowName',

    };

    let workflowNameFoundInUrl = false; // Flag to track if workflowName was found

    if (!!Object.keys(queryParams)?.length) {
      Object.keys(queryParams).forEach((paramKey) => {
        const formKey = paramKeyToFormKeyMap[paramKey];
        const rawValue = queryParams[paramKey];


        if (formKey) { // Check if it's a recognized parameter
          if (this.filterForm.contains(formKey)) { // If it's a form control
            const isMultiSelect = this.config.content.find(
              (f: any) => f.key === formKey
            )?.isMultiSelect;

            const valueArray = Array.isArray(rawValue)
              ? rawValue
              : typeof rawValue === 'string' && rawValue.includes(',')
              ? rawValue.split(',').map(decodeURIComponent)
              : isMultiSelect
              ? [rawValue] : rawValue;

            const patchValue = valueArray;

            this.filterForm.patchValue(
              {
                [formKey]: patchValue,
              },
              { emitEvent: true }
            );
            this.globalFilterService.updateFilterSelection(
              formKey,
              patchValue,
              this.filters?.find((elm: any) => elm.key === formKey)?.isQueryParam ||
                false
            );
          } else if (formKey === 'workflowName') { // If it's workflowName (not a form control)
            const isMultiSelect = false; // Workflow is not multi-select
            const valueArray = Array.isArray(rawValue)
              ? rawValue
              : typeof rawValue === 'string' && rawValue.includes(',')
              ? rawValue.split(',').map(decodeURIComponent)
              : isMultiSelect
              ? [rawValue] : rawValue;

            const patchValue = valueArray;

            // Update globalFilterService directly, as it's not a form control
            this.globalFilterService.updateFilterSelection(
              formKey,
              patchValue,
              true // It's a query parameter
            );
            workflowNameFoundInUrl = true; // Set flag
          }

        }
      });
      // After processing all query params, if workflowName was found, trigger API call
      if (workflowNameFoundInUrl) {
        setTimeout(() => {
          this.globalFilterService.initialTrigger();
        }, 0);
      }
    } else {
      setTimeout(() => {
        this.globalFilterService.initialTrigger();
      }, 200);
    }
  }



  private getDependentKeys(): Set<string> {
    const dependentKeys = new Set<string>();
    if (this.config?.content) {
      this.config.content.forEach((filter: any) => {
        if (filter.is_dependent && Array.isArray(filter.is_dependent)) {
          filter.is_dependent.forEach((key: string) => {
            dependentKeys.add(key);
          });

        }
      });
    }
    return dependentKeys;
  }


  private getQueryParams(): { [key: string]: string } {
  const queryParams: { [key: string]: string } = {};

  this.config?.content.forEach((elm: any) => {
    const val = this.filterForm.value[elm.key];

    if (val !== null && val !== undefined && val !== '') {
      if (Array.isArray(val)) {
        queryParams[elm.key] = val.join(','); // e.g. region=IN,US
      } else {
        queryParams[elm.key] = val;
      }
    }
  });
 

  return queryParams;
  
}


  private getWhereCondition(): any[] {
  const currentPath = this.router.url.split('?')[0]; 
  const dashboardName = currentPath.startsWith('/')
    ? currentPath.substring(1)
    : currentPath;

  let staticFilters: any[] = [];

  if (dashboardName === 'customer-overview') {
    staticFilters = [
      { attributeName: 'customer_name', operator: '!=', attributeValues: ['NA'], logicalOperator: 'AND' }
    ];
  } else if (dashboardName !== 'opportunity-overview') {
    staticFilters = [
      { attributeName: 'customer_name', operator: '!=', attributeValues: ['NA'], logicalOperator: 'AND' },
      { attributeName: 'latest_shop_order_flag', operator: '=', attributeValues: [true], logicalOperator: 'AND' }
    ];
  }

  // Collect all filters that have a value
  const dynamicFilters = this.config?.content
    .map((elm: any) => {
      const rawVal = this.filterForm.value[elm.key];
      if (rawVal === null || rawVal === undefined || rawVal === '' ||
          (Array.isArray(rawVal) && rawVal.length === 0)) {
        return null;
      }

      const values = Array.isArray(rawVal) ? rawVal : [rawVal];
      return {
        attributeName: elm?.key,
        operator: values.length > 1 ? 'IN' : '=',
        attributeValues: values,
        logicalOperator: 'AND',
      };
    })
    .filter(Boolean);


   
  // Fix chaining of logicalOperator
  if (dynamicFilters.length > 0) {
    dynamicFilters[dynamicFilters.length - 1].logicalOperator = '';
    if (staticFilters.length > 0) {
      staticFilters[staticFilters.length - 1].logicalOperator = 'AND';
    }
  } else if (staticFilters.length > 0) {
    staticFilters[staticFilters.length - 1].logicalOperator = '';
  }

  return [...staticFilters, ...dynamicFilters];
}


  resetButton() {

    this.globalFilterService.clearAllFilters();
  }

  isFilterVisible(filter: any): boolean {
    // New logic to hide based on another filter's value
    if (filter.hideWhen) {
      const parentControl = this.filterForm.get(filter.hideWhen.filter);
      if (parentControl) {
        const parentValue = parentControl.value;
        const valuesToHide = Array.isArray(filter.hideWhen.is) ? filter.hideWhen.is : [filter.hideWhen.is];
        if (valuesToHide.includes(parentValue)) {
          return false; // Hide this filter
        }
      }
    }

    // Existing logic for dependent filters
    if (!filter.is_dependent || filter.is_dependent.length === 0) {
      return true; // Not a dependent filter, so it's visible.
    }

    // It's a dependent filter. Check if all its parents have a value.
    return filter.is_dependent.every((depKey: any) => {
      const parentControl = this.filterForm.get(depKey);
      if (!parentControl) {
        return false;
      }
      const parentValue = parentControl.value;
      return parentValue !== null && parentValue !== undefined && parentValue !== '' && (!Array.isArray(parentValue) || parentValue.length > 0);
    });
  }

  onButtonSelectionChange(key: string) {
    this.selectedKey = key;
  }


  download(url: string) {
    const payload = {
      filter: {
        where: this.getWhereCondition(),
        join: {},
        orderBy: {},
      },
    };
    this.globalFilterService.downloadExcel(url, payload).subscribe({
      next: (blob: Blob) => {
        saveAs(blob, 'customerOverview.xlsx');
      },
      error: (err) => {
        console.error('Download failed', err);
      }
    });
  }

  filter(apiUrl: string): void {
    const filterConfig = this.filters.find(f => f.apiUrl === apiUrl && f.type === 'filter-icon');
    if (!filterConfig) {
      console.error('Filter configuration not found for apiUrl:', apiUrl);
      return;
    }
    const deamValue = this.filterForm.get('deam')?.value;
    const dialogRef = this.dialog.open(FilterDialogComponent, {
      panelClass: 'filter-dialog-panel',
      data: { 
        ...filterConfig,
        filterConfigUrl: apiUrl, 
        selectedDeam: deamValue
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      console.log('The dialog was closed', result);
      if (result && result.rules) {
        // Apply the filters from the dialog by updating the global filter state
        this.globalFilterService.updateFilterSelection('filter', result.rules, false);
      }
    });
  }
}