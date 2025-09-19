import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormsModule } from '@angular/forms';
import { MatButtonToggleModule } from '@angular/material/button-toggle';


export interface Rule {
  field: string;
  operator: string;
  value?: any;
}

export interface RuleSet {
  condition: 'and' | 'or';
  rules: (Rule | RuleSet)[];
}

@Component({
  selector: 'app-filter-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatInputModule,
    MatFormFieldModule,
    FormsModule,
    MatButtonToggleModule
  ],
  templateUrl: './filter-dialog.component.html',
  styleUrl: './filter-dialog.component.scss'
})
export class FilterDialogComponent {
  query: RuleSet = {
    condition: 'and',
    rules: []
  };

  // Example fields and operators. In a real app, you'd probably fetch these.
  fields = [
    { value: 'code', viewValue: 'Code' },
    { value: 'name', viewValue: 'Name' },
    { value: 'pricing_admin_owner', viewValue: 'Pricing Admin Owner' }
  ];

  operators = [
    { value: 'is equal to', viewValue: 'Is equal to' },
    { value: 'is not equal to', viewValue: 'Is not equal to' },
    { value: 'contains', viewValue: 'Contains' },
    { value: 'does not contain', viewValue: 'Does not contain' }
  ];

  constructor(
    public dialogRef: MatDialogRef<FilterDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { filterConfigUrl: string, query?: RuleSet }
  ) {
    if (data.query) {
      this.query = data.query;
    } else {
      // Start with one default rule if no query is provided
      this.addRule(this.query);
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onSave(): void {
    // For now, save and apply do the same.
    // This could be extended to save the filter configuration without applying it.
    this.dialogRef.close(this.query);
  }

  onApply(): void {
    this.dialogRef.close(this.query);
  }

  addRule(ruleSet: RuleSet): void {
    ruleSet.rules.push({ field: this.fields[0].value, operator: this.operators[0].value, value: '' });
  }

  addRuleSet(ruleSet: RuleSet): void {
    ruleSet.rules.push({
      condition: 'and',
      rules: []
    });
  }

  removeRule(ruleSet: RuleSet, rule: Rule | RuleSet): void {
    const index = ruleSet.rules.indexOf(rule);
    if (index > -1) {
      ruleSet.rules.splice(index, 1);
    }
  }

  isRuleSet(rule: any): rule is RuleSet {
    return rule && typeof rule === 'object' && 'condition' in rule;
  }
}
