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
  private unSubscribe$ = new Subject<void>();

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
        console.log('[Filter Stream] Incoming filters:', filters);

        if (filters?.widgetId === this.widgetId) {
          return;
        }

        this.fetchData(filters);
      });
  }

  initForm(): void {
    console.log('[Init Form] Fields:', this.data?.fields);
    if (this.data?.fields) {
      for (const field of this.data.fields) {
        this.form.addControl(field.key, new FormControl(field.default || ''));
      }
    }
  }

  fetchData(filters: any) {
    this.isLoading = true;

    const sliderRange = filters?.queryParams?.['slider_range'];

    console.log('[Fetch Data] Raw slider_range from queryParams:', sliderRange);

    if (Array.isArray(sliderRange) && sliderRange.length === 2) {
      const startOffset = sliderRange[0];
      const endOffset = sliderRange[1];

      // console.log(`[Fetch Data] Parsed slider rangeStart: ${startOffset}, rangeEnd: ${endOffset}`);
      this.generateYearRange(startOffset, endOffset);
      this.inputsVisible = true;
    } else {
      console.warn('[Fetch Data] slider_range is not a valid 2-element array');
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
          console.log('[Fetch Data] Config API response:', res);
          this.isLoading = false;
        },
        error: (err) => {
          console.error('[Fetch Data] Config API error:', err);
          this.isLoading = false;
        },
      });
  }



  generateYearRange(startOffset: number, endOffset: number) {
    this.yearRange = [];

    for (let i = startOffset + 1; i <= endOffset; i++) {
      const year = this.baseYear + i;
      this.yearRange.push(year);
    }

    console.log('[Year Range] Updated yearRange:', this.yearRange);
  }


  onSubmit() {
    console.log('[Submit] Form data:', this.form.value);
  }

  onCancel() {
    console.log('[Cancel] Resetting form');
    this.form.reset();
  }

  onRecalculate() {
    console.log('[Recalculate] Triggered with form value:', this.form.value);
  }

  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
    console.log('[Destroy] Component destroyed');
  }
}
