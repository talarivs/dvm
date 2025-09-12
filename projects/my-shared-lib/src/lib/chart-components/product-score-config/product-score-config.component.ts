import { Component } from '@angular/core';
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
  currentMarketScore = 6.95;
  currentFinancialScore = 4.1;

  // Target Scores
  marketScore = 7.45;
  financialScore = 5.0;

  // Generation Settings
  scenarios = 5;
  tolerance = 0.1;

  availableScenarios = [1, 2, 3, 5, 10];

  generateScenarios() {
    console.log('Generate Scenarios Clicked:', {
      marketScore: this.marketScore,
      financialScore: this.financialScore,
      scenarios: this.scenarios,
      tolerance: this.tolerance
    });
  }
}
