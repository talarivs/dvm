import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

@Component({
  selector: 'lib-config',
  templateUrl: './config.component.html',
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatSlideToggleModule,
    MatIconModule
  ],
  styleUrls: ['./config.component.scss']
})
export class ConfigComponent implements OnInit {
  factors = [
    { name: 'TCO', enabled: true },
    { name: 'Affordability', enabled: true },
    { name: 'Availability', enabled: true },
    { name: 'Sustainability', enabled: true },
    { name: 'Reactive Cost', enabled: true },
    { name: 'Warranty Cost', enabled: true },
    { name: 'Proactive Cost', enabled: true },
    { name: 'Actual Revenue', enabled: true },
    { name: 'Actual Aftermarket Revenue', enabled: true },
    { name: 'Quarter Cost HP', enabled: true }
  ];

  constructor(
    public dialogRef: MatDialogRef<ConfigComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) { }

  ngOnInit() {
    const saved = localStorage.getItem('appConfig');
    if (saved) {
      const savedConfig = JSON.parse(saved);
      // Map saved values back into the factor list
      this.factors = this.factors.map(factor => {
        const key = this.toKey(factor.name);
        return {
          ...factor,
          enabled: savedConfig[key] !== undefined ? savedConfig[key] : factor.enabled
        };
      });
    }
  }

  save() {
    const config: Record<string, boolean> = {};
    this.factors.forEach(factor => {
      const key = this.toKey(factor.name);
      config[key] = factor.enabled;
    });

    localStorage.setItem('appConfig', JSON.stringify(config));
    this.dialogRef.close(true); // return true to indicate save
  }

  reset() {
    this.factors = [
      { name: 'TCO', enabled: true },
      { name: 'Affordability', enabled: true },
      { name: 'Availability', enabled: true },
      { name: 'Sustainability', enabled: true },
      { name: 'Reactive Cost', enabled: true },
      { name: 'Warranty Cost', enabled: true },
      { name: 'Proactive Cost', enabled: true },
      { name: 'Actual Revenue', enabled: true },
      { name: 'Actual Aftermarket Revenue', enabled: true },
      { name: 'Quarter Cost HP', enabled: true }
    ];
    const config: Record<string, boolean> = {};
    this.factors.forEach(factor => {
      const key = this.toKey(factor.name);
      config[key] = factor.enabled;
    });

    localStorage.setItem('appConfig', JSON.stringify(config));
  }

  closeIconClick() {
    this.dialogRef.close(false);
  }

  private toKey(name: string): string {
    return name.toLowerCase().replace(/\s+/g, '_');
  }
}
