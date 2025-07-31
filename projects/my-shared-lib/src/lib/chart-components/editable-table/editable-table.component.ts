import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ConfigService } from '../../shared-services/config.service';
import { Subject, takeUntil } from 'rxjs';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ButtonComponent } from '../../global-components/button/button.component';
import { formatDecimalWithCommas } from '../../utils/format.utils';

@Component({
  selector: 'app-editable-table',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatButtonModule,
    MatInputModule,
    ButtonComponent,
    MatProgressSpinnerModule
  ],
  templateUrl: './editable-table.component.html',
  styleUrl: './editable-table.component.scss'
})
export class EditableTableComponent {
  @Input() data!: any;

  @Input() set widgetId(val: string) {
    this._widgetId = val;
  }
  get widgetId(): string {
    return this._widgetId || this.data?.widgetId;
  }

  private _widgetId!: string;

  form: FormGroup;
  isLoading = false;

  baseYear = 2025;
  yearRange: number[] = [2026, 2027, 2028]; // default
  inputsVisible = false;
  editedPercentage: { [barKey: string]: number } = {};
  private unSubscribe$ = new Subject<void>();
  public formatDecimalWithCommas = formatDecimalWithCommas;

  constructor(
    private fb: FormBuilder,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {
    this.form = this.fb.group({});
  }

  ngOnInit(): void {
    this.initForm();

    this.globalFilterService.filter$
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe((filters: any) => {
        if (filters?.widgetId === this.widgetId) {
          return;
        }

        this.fetchData(filters);
      });
  }

  initForm(): void {
    if (this.data?.fields) {
      for (const field of this.data.fields) {
        this.form.addControl(field.key, new FormControl(field.default || ''));
      }
    }
  }

  fetchData(filters: any) {
    this.isLoading = true;

    const sliderRange = filters?.queryParams?.['slider_range'];
    if (Array.isArray(sliderRange) && sliderRange.length === 2) {
      const startOffset = sliderRange[0];
      const endOffset = sliderRange[1];

      this.generateYearRange(startOffset, endOffset);
      this.inputsVisible = true;
    } else {
      this.inputsVisible = false;
    }

    this.configService
      .getConfig(this.data.apiUrl, {
        ...filters,
        useQueryParams: this.data?.useQueryParams || false,
      })
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res: any) => {
          this.updateFormWithApiResponse(res);
          this.isLoading = false;
        },
        error: (err) => {
          this.isLoading = false;
        }
      });
  }

  private updateFormWithApiResponse(res: any) {
    const percentage = res?.totalOpportunity?.percentage || [];
    const priceList = res?.totalOpportunity?.priceList || [];

    this.yearRange.forEach((year, index) => {
      const opportunityKey = `opportunity_${year}`;
      const salesKey = `sales_${year}`;
      const notesKey = `notes_${year}`;

      if (!this.form.contains(opportunityKey)) {
        this.form.addControl(opportunityKey, new FormControl(''));
      }
      if (!this.form.contains(salesKey)) {
        this.form.addControl(salesKey, new FormControl({ value: '', disabled: true }));
      }
      if (!this.form.contains(notesKey)) {
        this.form.addControl(notesKey, new FormControl(''));
      }

      this.form.get(opportunityKey)?.setValue(percentage[year - this.baseYear] ?? '');
      this.form.get(salesKey)?.setValue(priceList[year - this.baseYear] ?? '');
    });
  }

  getControl(name: string): FormControl {
    return this.form.get(name) as FormControl;
  }

  generateYearRange(startOffset: number, endOffset: number) {
    this.yearRange = [];

    for (let i = startOffset + 1; i <= endOffset; i++) {
      const year = this.baseYear + i;
      this.yearRange.push(year);
    }
  }

  onOpportunityChange(year: number): void {
    const controlName = `opportunity_${year}`;
    const value = this.form.get(controlName)?.value;

    if (value === '' || value === null || isNaN(value)) return;

    const barKey = `bar${year - this.baseYear}`;
    this.editedPercentage[barKey] = value;

    const queryParams: any = {};
    Object.entries(this.editedPercentage).forEach(([key, val]) => {
      queryParams[key] = val;
    });

    this.configService
      .getConfig(this.data.apiUrl, {
        queryParams,
        useQueryParams: true,
      })
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res: any) => {
          this.updateFormWithApiResponse(res);
        },
        error: (err) => {
        },
      });
  }

  handleAction(actionKey: string) {
    switch (actionKey) {
      case 'recalculate':
        this.onRecalculate();
        break;
      case 'submit':
        this.onSubmit();
        break;
      case 'cancel':
        this.onCancel();
        break;
      case 'ComparisonView':
      case 'FilteredView':
        this.globalFilterService.updateFilterSelection('viewType', [actionKey], true);
        break;
    }
  }

  onSubmit() {
    const queryParams: any = {};
    this.yearRange.forEach(year => {
      const controlName = `opportunity_${year}`;
      const value = this.form.get(controlName)?.value;
      if (value !== '' && value !== null && !isNaN(value)) {
        const barKey = `bar${year - this.baseYear}`;
        queryParams[barKey] = value;
      }
    });

    const submitUrl = this.data?.submitApiUrl;
    if (!submitUrl) {
      console.error('Submit API URL not defined in config.');
      return;
    }

    this.configService
      .getConfig(submitUrl, {
        queryParams,
        useQueryParams: true,
      })
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res: any) => {
          console.log('Submit success:', res);
          // Optionally update the form or show a message
        },
        error: (err) => {
          console.error('Submit error:', err);
        },
      });
  }





  onCancel() {
    this.form.reset();
  }

  onRecalculate() {
    const queryParams: any = {};
    this.yearRange.forEach(year => {
      const controlName = `opportunity_${year}`;
      const value = this.form.get(controlName)?.value;
      if (value !== '' && value !== null && !isNaN(value)) {
        const barKey = `bar${year - this.baseYear}`;
        queryParams[barKey] = value;
      }
    });

    this.configService
      .getConfig(this.data.apiUrl, {
        queryParams,
        useQueryParams: true,
      })
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res: any) => {
          this.updateFormWithApiResponse(res);
        },
        error: (err) => {
        },
      });
  }

  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
  }
}
