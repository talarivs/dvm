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
import { elementAt, startWith } from 'rxjs';
import { MatIcon } from '@angular/material/icon';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ActivatedRoute } from '@angular/router';
import { ButtonComponent } from "../button/button.component";

@Component({
  selector: 'app-global-filter',
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatSelectModule,
    FormsModule,
    ReactiveFormsModule,
    GlobalDropdownComponent,
    MatSliderComponent,
    MatIcon,
    ButtonComponent
],
  templateUrl: './global-filter.component.html',
  styleUrl: './global-filter.component.scss',
})
export class GlobalFilterComponent {
  @Input() config!: any;
  filters!: any[];
  options: any = {};
  filterForm: FormGroup = new FormGroup({});

  constructor(private http: HttpClient, private configService: ConfigService, private globalFilterService: GlobalFilterService,  private route: ActivatedRoute) {}

  ngOnInit(): void {
    const { apiUrl } = this.config;
    this.filters = this.config?.content || [];

    this.filters.forEach((item: any) => {
      this.filterForm.addControl(item?.key, new FormControl(null));
    });

      const queryParams = this.route.snapshot.queryParams;
      Object.keys(queryParams).forEach((key) => {
        if (this.filterForm.contains(key)) {
          
          const value = queryParams[key].includes(',')
            ? queryParams[key].split(',')
            : [queryParams[key]];
          this.filterForm.get(key)?.patchValue(value);
        }
      });

    this.filterForm.valueChanges
      .pipe(startWith(this.filterForm.value))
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
                return {
                  ...filter,
                  optionsList: res[filter.key],
                };
              }
              return filter;
            });
            this.options = res;
          });
      });
  }

  private getWhereCondition() {
    const where: any[] = [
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

    this.config.content.forEach((elm: any) => {
      if (
        !!this.filterForm.value[elm.key] &&
        !elm.isQueryParam &&
        !!this.filterForm.value
      ) {
        where.push({
          attributeName: elm.key,
          operator: '=',
          attributeValues: Array.isArray(this.filterForm.value[elm.key])
            ? this.filterForm.value[elm.key]
            : [this.filterForm.value[elm.key]],
          logicalOperator: 'AND',
        });
      }
    });
    where[where.length - 1].logicalOperator = '';
    return where;
  }

  resetButton() {
    this.filterForm.reset();

    // Reset GlobalFilterService state
    const defaultFilters = {
      queryParams: {},
      requestParams: {},
    };

    // Notify subscribers (like charts and stat cards) of the reset
    this.globalFilterService.updateAllFilters(defaultFilters);
  }
}
