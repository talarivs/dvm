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
  imports: [CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatButtonModule,
    MatInputModule,
    ButtonComponent,
    MatProgressSpinnerModule],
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
        if (filters?.widgetId === this.widgetId) return;
        this.fetchData(filters);
      });
  }

  initForm(): void {
    if (this.data?.fields) {
      for (const field of this.data.fields) {
        this.form.addControl(
          field.key,
          new FormControl(field.default || '')
        );
      }
    }
  }

  fetchData(filters: any) {
    this.isLoading = true;
    this.configService
      .getConfig(this.data.apiUrl, {
        ...filters,
        useQueryParams: this.data?.useQueryParams || false,
      })
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res: any) => {
          // Optionally update form fields from backend
          this.isLoading = false;
        },
        error: () => {
          this.isLoading = false;
        },
      });
  }

  onSubmit() {
    console.log('Submit:', this.form.value);
    // You can use configService to post this data if needed
  }

  onCancel() {
    this.form.reset();
  }

  onRecalculate() {
    console.log('Recalculate triggered with:', this.form.value);
    // Emit or process recalculation
  }

  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
  }

}
