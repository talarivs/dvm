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
  imports: [CommonModule,
    FormsModule,              
    MatDialogModule,
    MatButtonModule,
    MatSlideToggleModule,
    MatIconModule],

  styleUrls: ['./config.component.scss']
})
export class ConfigComponent implements OnInit {
  factors = [
    { name: 'TCO', enabled: false },
    { name: 'Affordability', enabled: true },
    { name: 'Availability', enabled: false },
    { name: 'Sustainability', enabled: true }
  ];

  constructor(
    public dialogRef: MatDialogRef<ConfigComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) { }

  ngOnInit() {
    const saved = localStorage.getItem('appConfig');
    if (saved) this.factors = JSON.parse(saved);
  }

  save() {
    localStorage.setItem('appConfig', JSON.stringify(this.factors));
    this.dialogRef.close(true); // return true to indicate save
  }

  cancel() {
    this.dialogRef.close(false);
  }

  closeIconClick() {
    this.cancel();
  }
}
