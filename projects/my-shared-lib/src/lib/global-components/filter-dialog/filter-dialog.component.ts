import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule } from '@angular/forms';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'app-filter-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatInputModule,
    MatFormFieldModule,
    MatButtonToggleModule
  ],
  templateUrl: './filter-dialog.component.html',
  styleUrl: './filter-dialog.component.scss'
})
export class FilterDialogComponent implements OnInit {
  queryForm!: FormGroup;

  constructor(
    public dialogRef: MatDialogRef<FilterDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { filterConfigUrl: string; selectedDeam: string; method?: string },
    private fb: FormBuilder,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {}

  ngOnInit(): void {
    this.queryForm = this.fb.group({
      condition: [{ value: 'AND', disabled: true }],
      rules: this.fb.array([])
    });

    if (this.data.filterConfigUrl) {
      const filters = this.globalFilterService.getCurrentFilters();

      this.configService
        .getApi(this.data.filterConfigUrl, filters, this.data, this.data?.method || 'POST')
        .subscribe({
          next: (config: any) => {
            let rules = config.default || [];

            if (this.data.selectedDeam && config[this.data.selectedDeam]) {
              rules = config[this.data.selectedDeam];
            } else if (Array.isArray(config)) {
              rules = config;
            }

            this.initializeForm(rules);
          },
          error: (err) => console.error('Error fetching filter config', err)
        });
    }
  }

  initializeForm(rules: any[]): void {
    let nestingLevel = 0;
    const ruleControls = rules.map((rule) => {
      if (rule.scope === '(') nestingLevel++;
      const currentLevel = nestingLevel;

      const control = this.createRuleGroup(rule, currentLevel);

      if (rule.scope === ')') nestingLevel = Math.max(0, nestingLevel - 1);
      return control;
    });
    this.queryForm.setControl('rules', this.fb.array(ruleControls));
  }

  createRuleGroup(rule: any, nestingLevel: number = 0): FormGroup {
    return this.fb.group({
      attributeName: [rule.attributeName || ''],
      operator: [rule.operator || ''],
      attributeValue: [rule.attributeValue || []],
      scope: [rule.scope || ''],
      logicalOperator: [rule.logicalOperator || 'AND'],
      nestingLevel: [nestingLevel]
    });
  }

  get rules(): FormArray {
    return this.queryForm.get('rules') as FormArray;
  }

  removeRule(index: number): void {
    this.rules.removeAt(index);
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onApply(): void {
    this.dialogRef.close(this.queryForm.value);
  }
}
