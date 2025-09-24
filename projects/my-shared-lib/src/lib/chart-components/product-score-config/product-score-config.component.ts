import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { GlobalService } from '../../shared-services/global.service';
import { Subject, takeUntil, auditTime, filter } from 'rxjs';

@Component({
  selector: 'app-product-score-config',
  imports: [CommonModule, FormsModule, MatIconModule],
  standalone: true,
  templateUrl: './product-score-config.component.html',
  styleUrl: './product-score-config.component.scss'
})
export class ProductScoreConfigComponent implements OnInit, OnDestroy {
  @Input() data!: any;

  // Read-only (dynamic from API)
  currentMarketScore = 0;      // "Product Fit for Market Score"
  currentFinancialScore = 0;   // "Financial & Strategic Significance Score"
  availableScenarios: number[] = [];

  // Global slider config (keep if you use a shared max/step/tolerance)
  sliderMin = 0;
  sliderMax = 10;
  sliderStep = 0.1;
  toleranceMax = 2;

  // NEW: per-score mins (exposed for HTML bindings)
  marketSliderMin = 0;       // = Product Fit for Market Score
  financialSliderMin = 0;    // = Financial & Strategic Significance Score

  // User-editable
  marketScore = 0;
  financialScore = 0;
  scenarios: number | null = 1;
  tolerance = 0;

  filters: any = {};
  private destroy$ = new Subject<void>();

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    private globalService: GlobalService
  ) {}

  // Helper: find a metric row by label and return its numeric value
  private readMetricNum(options: any[], label: string): number | undefined {
    const row = options?.find(
      (x: any) => String(x?.Metric).trim().toLowerCase() === label.trim().toLowerCase()
    );
    if (!row) return undefined;
    const n = Number(row['Current Product Price']);
    return Number.isFinite(n) ? n : undefined;
  }

  ngOnInit(): void {
    if (this.data) {
      // Fallbacks (until first API response)
      this.currentMarketScore = this.data.currentScores?.market ?? 0;
      this.currentFinancialScore = this.data.currentScores?.financial ?? 0;

      this.marketScore = this.data.initialValues?.marketTarget ?? 0;
      this.financialScore = this.data.initialValues?.financialTarget ?? 0;
      this.tolerance = this.data.initialValues?.tolerance ?? 0;

      this.availableScenarios = this.data.generationSettings?.availableScenarios ?? [];
      this.sliderMin = this.data.sliderConfig?.min ?? 0;
      this.sliderMax = this.data.sliderConfig?.max ?? 10;
      this.sliderStep = this.data.sliderConfig?.step ?? 0.1;
      this.toleranceMax = this.data.sliderConfig?.toleranceMax ?? 2;

      // INITIAL LOAD (push params to URL like TableComponent)
      const method = (this.data?.method || 'post').toLowerCase();
      const initialParams = {
        ...this.data?.initialQueryParams,
        target_x: this.marketScore,
        target_y: this.financialScore,
        num_scenarios: this.scenarios,
        tolerance: this.tolerance
      };

      this.configService
        .getConfig(this.data.apiUrl, initialParams, method, true)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res: any) => this.applyDynamicResponse(res),
          error: (err) => console.error('Error loading initial ProductScoreConfig data', err),
        });
    }

    // Subscribe to global filters, sync URL, and apply dynamic values
    this.globalService.filters$
      .pipe(
        auditTime(50),
        filter((filters) => !!filters),
        takeUntil(this.destroy$)
      )
      .subscribe((filters) => {
        this.filters = { ...filters.filter };
        const method = (this.data?.method || 'post').toLowerCase();
        const params = {
          ...this.filters,
          target_x: this.marketScore,
          target_y: this.financialScore,
          num_scenarios: this.scenarios,
          tolerance: this.tolerance
        };
        this.configService
          .getConfig(this.data.apiUrl, params, method, true)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (res: any) => this.applyDynamicResponse(res),
            error: (err) => console.error('Error syncing filters to URL', err),
          });
      });
  }

  generateScenarios() {
    const payload = {
      ...this.filters,
      target_x: this.marketScore,
      target_y: this.financialScore,
      num_scenarios: this.scenarios,
      tolerance: this.tolerance
    };

    const method = (this.data?.method || 'get').toLowerCase();
    this.configService
      .getConfig(this.data.apiUrl, payload, method, true)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.applyDynamicResponse(res);        // update mins & current scores from response
          this.globalService.generateScenarios(payload); // notify listeners
        },
        error: (err) => console.error('Error generating scenarios', err),
      });
  }

  private applyDynamicResponse(res: any): void {
    const options: any[] = res?.options ?? [];

    // Scores → also define per-slider mins
    const productFit = this.readMetricNum(options, 'Product Fit for Market Score');
    const finStrategic = this.readMetricNum(options, 'Financial & Strategic Significance Score');

    if (productFit !== undefined) {
      this.currentMarketScore = productFit;
      this.marketSliderMin = productFit;          // MIN for market slider
    }
    if (finStrategic !== undefined) {
      this.currentFinancialScore = finStrategic;
      this.financialSliderMin = finStrategic;     // MIN for financial slider
    }

    // Optional: global slider config from response if backend emits such rows
    const sliderMinFromRes = this.readMetricNum(options, 'Slider Min');
    const sliderMaxFromRes = this.readMetricNum(options, 'Slider Max');
    const sliderStepFromRes = this.readMetricNum(options, 'Slider Step');
    const toleranceMaxFromRes = this.readMetricNum(options, 'Tolerance Max');

    if (sliderMinFromRes !== undefined) this.sliderMin = sliderMinFromRes;
    if (sliderMaxFromRes !== undefined) this.sliderMax = sliderMaxFromRes;
    if (sliderStepFromRes !== undefined) this.sliderStep = sliderStepFromRes;
    if (toleranceMaxFromRes !== undefined) this.toleranceMax = toleranceMaxFromRes;

    // Clamp editable values using their OWN mins and shared max
    const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);
    this.marketScore = clamp(this.marketScore, this.marketSliderMin, this.sliderMax);
    this.financialScore = clamp(this.financialScore, this.financialSliderMin, this.sliderMax);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}

