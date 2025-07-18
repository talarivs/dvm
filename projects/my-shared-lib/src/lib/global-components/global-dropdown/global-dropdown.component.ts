import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  Component,
  EventEmitter,
  forwardRef,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import {
  ControlValueAccessor,
  FormControl,
  FormsModule,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { map, startWith } from 'rxjs';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-global-dropdown',
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatSelectModule,
    FormsModule,
    ReactiveFormsModule,
    NgxMatSelectSearchModule,
    MatTooltipModule,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => GlobalDropdownComponent),
      multi: true,
    },
  ],
  templateUrl: './global-dropdown.component.html',
  styleUrl: './global-dropdown.component.scss',
})
export class GlobalDropdownComponent
  implements ControlValueAccessor, OnInit, OnChanges
{
  @Input() data: any;
  @Input() options: any[] = [];
  @Output() filterChanged = new EventEmitter<any>();

  selected: any[] = [];
  searchCtrl = new FormControl('');
  filteredOptions: any[] = [];

  selectedDropdownList: { [key: string]: any[] } = {};

  private onChangeFn: (value: any) => void = () => {};
  private onTouchedFn: () => void = () => {};

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (!!this.data?.apiUrl) {
      this.configService.getConfig(this.data?.apiUrl, null, this.data?.method).subscribe({
        next: (res) => {
        const key = this.data.options;
        const optionValues = res[key] || [];

        this.options = optionValues;
          this.filteredOptions = this.options;
        this.data.optionsList = this.options;
        },
        error: (err) => console.error(err),
      });
    } else {
      this.filteredOptions = this.data?.optionsList || [];
    }
  }

  ngOnInit(): void {
    this.searchDropOptions();
  }

  private searchDropOptions() {
    // Search functionality
    this.searchCtrl.valueChanges
      .pipe(
        startWith(''),
        map((searchText) => {
          const lower = (searchText || '').toLowerCase();
          return this.data?.optionsList?.filter((opt: any) => {
            const valueToCheck =
              typeof opt === 'string'
                ? opt
                : (opt.name || opt.value || '').toString();
            return valueToCheck.toLowerCase().includes(lower);
          });
        })
      )
      .subscribe((filtered) => {
        this.filteredOptions = filtered;
      });
  }

  onChange(): void {
    this.onChangeFn(this.selected);
    this.onTouchedFn();

    if (this.data && this.data?.key) {
      this.globalFilterService.updateFilterSelection(
        this.data?.key,
        this.selected,
        this.data?.isQueryParam
      );
    }
    this.filterChanged.emit(this.selected);
  }

  writeValue(value: any): void {
    // this.selected = value ?? (this.data?.isMultiSelect ? [] : '');
     this.selected = value || [];
  }

  registerOnChange(fn: any): void {
    this.onChangeFn = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouchedFn = fn;
  }

  setDisabledState?(isDisabled: boolean): void {}
}
