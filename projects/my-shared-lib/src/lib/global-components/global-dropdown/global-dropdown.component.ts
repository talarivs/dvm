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
import { MatCheckbox, MatCheckboxModule } from '@angular/material/checkbox';
import { MatPseudoCheckboxModule } from '@angular/material/core';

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
    MatCheckboxModule,
    MatPseudoCheckboxModule,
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
      this.configService
        .getConfig(this.data?.apiUrl, null, this.data?.method)
        .subscribe({
          next: (res) => {
            this.options = res?.data || [];
            this.filteredOptions = this.options;
            this.data.optionsList = this.options;
          },
          error: (err) => console.error(err),
        });
    } else {
      this.filteredOptions = this.options || [];
    }
  }

  ngOnInit(): void {
    this.searchDropOptions();
  }

  get isAllSelected(): boolean {
    return (
      !!this.selected.length &&
      this.filteredOptions.every((opt) => this.selected.includes(opt))
    );
  }

  isIndeterminate() {
    return (
      this.selected.length &&
      !this.isAllSelected &&
      this.filteredOptions.some((opt) => this.selected.includes(opt))
    );
  }

  toggleSelectAll(event: any): void {
    event.stopPropagation();
    if (this.isAllSelected) {
      // Deselect all visible options
      this.selected = this.selected.filter(
        (opt) => !this.filteredOptions.includes(opt)
      );
    } else {
      // Add all visible (filtered) options, avoid duplicates
      const allVisible = this.filteredOptions || [];
      const alreadySelected = this.selected || [];
      const combined = new Set([...alreadySelected, ...allVisible]);
      this.selected = Array.from(combined);
    }

    // Patch the model & emit changes
    this.onChange();
  }

  private searchDropOptions() {
    // Search functionality
    this.searchCtrl.valueChanges
      .pipe(
        startWith(''),
        map((searchText) => {
          const lower = (searchText || '').toLowerCase();
          return this.options?.filter((opt: any) => {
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
      this.globalFilterService.activeFilter = this.data?.key;
      this.globalFilterService.updateFilterSelection(
        this.data?.key,
        this.selected?.filter((elm: any) => elm !== 'all'),
        this.data?.isQueryParam
      );
    }
    this.filterChanged.emit(this.selected?.filter((elm: any) => elm !== 'all'));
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
