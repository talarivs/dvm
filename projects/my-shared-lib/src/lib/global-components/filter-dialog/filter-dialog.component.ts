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
import { HttpClient } from '@angular/common/http';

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

  fields: string[] = [];
  operators: string[] = [];

  constructor(
    public dialogRef: MatDialogRef<FilterDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { filterConfigUrl: string },
    private http: HttpClient,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.queryForm = this.fb.group({
      condition: 'AND', // Default condition for the root
      rules: this.fb.array([])
    });

    if (this.data.filterConfigUrl) {
      this.http.get<any[]>(this.data.filterConfigUrl).subscribe(config => {
        this.populateFieldAndOperatorLists(config);
        this.initializeForm(config);
      });
    }
  }

  initializeForm(rules: any[]): void {
    let nestingLevel = 0;
    const ruleControls = rules.map(rule => {
      if (rule.scope === '(') {
        nestingLevel++;
      }
      
      // The level for the current rule is the level *before* any decrement for this same rule.
      const currentLevel = nestingLevel;
      const control = this.createRuleGroup(rule, currentLevel);
      
      if (rule.scope === ')') {
        nestingLevel = Math.max(0, nestingLevel - 1);
      }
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

  populateFieldAndOperatorLists(config: any[]): void {
      const fieldSet = new Set<string>();
      const operatorSet = new Set<string>();
      config.forEach(rule => {
          fieldSet.add(rule.attributeName);
          operatorSet.add(rule.operator);
      });
      this.fields = [...fieldSet];
      this.operators = [...operatorSet];
  }

  get rules(): FormArray {
    return this.queryForm.get('rules') as FormArray;
  }

  addRule(): void {
    this.rules.push(this.createRuleGroup({}));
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
