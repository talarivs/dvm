import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-product-score-config',
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './product-score-config.component.html',
  styleUrl: './product-score-config.component.scss'
})
export class ProductScoreConfigComponent {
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

  ngOnInit(): void {
    if (this.data) {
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
  }

  generateScenarios() {
    console.log('Generate Scenarios Clicked:', {
      marketScore: this.marketScore,
      financialScore: this.financialScore,
      scenarios: this.scenarios,
      tolerance: this.tolerance
    });
  }
}
