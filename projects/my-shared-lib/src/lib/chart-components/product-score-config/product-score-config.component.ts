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
  @Input() data!: any; // Config passed from parent

  // Read-only from config
  currentMarketScore = 0;
  currentFinancialScore = 0;
  availableScenarios: number[] = [];

  sliderMin = 0;
  sliderMax = 10;
  sliderStep = 0.1;
  toleranceMax = 2;

  // User-editable (initial values come from config)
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

  ngOnInit(): void {
    if (this.data) {


      this.configService
  .getConfig(this.data.apiUrl, this.data)
      .subscribe({
        next: (res: any) => {
          let tableData = res?.options || [];
          console.log('Table data loaded:', tableData);
         

          // this.displayedColumns =
          //   this.data?.headerColumns?.map((col: any) => col.key) || [];
          // this.columnLabels = Object.fromEntries(
          //   this.data?.headerColumns?.map((col: any) => [col.key, col.label]) ||
          //     []
          // );
        },
        error: (err) => {
          // this.isLoading = false;
          console.error('Error loading table data', err);
        },
      });
      // current scores
      this.currentMarketScore = this.data.currentScores?.market ?? 0;
      this.currentFinancialScore = this.data.currentScores?.financial ?? 0;

      // initial values
      this.marketScore = this.data.initialValues?.marketTarget ?? 0;
      this.financialScore = this.data.initialValues?.financialTarget ?? 0;
      this.tolerance = this.data.initialValues?.tolerance ?? 0;

      // generation settings
      this.availableScenarios = this.data.generationSettings?.availableScenarios ?? [];

      // slider config
      this.sliderMin = this.data.sliderConfig?.min ?? 0;
      this.sliderMax = this.data.sliderConfig?.max ?? 10;
      this.sliderStep = this.data.sliderConfig?.step ?? 0.1;
      this.toleranceMax = this.data.sliderConfig?.toleranceMax ?? 2;
    }

    // subscribe to global filters (same as TableComponent)
    this.globalService.filters$
      .pipe(
        auditTime(50),
        filter((filters) => !!filters),
        takeUntil(this.destroy$)
      )
      .subscribe((filters) => {
        this.filters = { ...filters.filter };
        console.log('ProductScoreConfig got filters:', this.filters);
      });
  }

  generateScenarios() {
    const payload = {
      ...this.filters, // include global filters
      target_x: this.marketScore,
      target_y: this.financialScore,
      num_scenarios: this.scenarios,
      tolerance: this.tolerance
    };

    console.log('Generate Scenarios API payload:', payload);

    // this.configService
    //   .getConfig(this.data.apiUrl, payload, 'post', true)
    //   .pipe(takeUntil(this.destroy$))
    //   .subscribe({
    //     next: (res: any) => {
    //       console.log('Scenarios generated successfully:', res);
    //     },
    //     error: (err) => {
    //       console.error('Error generating scenarios', err);
    //     }
    //   });
    console.log('Broadcasting scenario generation payload:', payload);
    this.globalService.generateScenarios(payload);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
