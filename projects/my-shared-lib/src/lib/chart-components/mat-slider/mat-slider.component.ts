import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatSliderModule } from '@angular/material/slider';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-mat-slider',
  standalone: true,
  imports: [CommonModule, MatSliderModule, FormsModule],
  templateUrl: './mat-slider.component.html',
  styleUrl: './mat-slider.component.scss'
})
export class MatSliderComponent implements OnInit {
  @Input() data!: any; // input like bar-chart
  @Output() valueChange = new EventEmitter<{ start: number; end: number }>();

  min!: number;
  max!: number;
  step!: number;
  label!: string;

  rangeStart!: number;
  rangeEnd!: number;

  ngOnInit() {
    if (!this.data) {
      console.error('Slider data not provided');
      return;
    }

    this.min = this.data.min ;
    this.max = this.data.max ;
    this.step = this.data.step ;
    this.label = this.data.label ?? 'Slider';

    this.rangeStart = this.data.rangeStart ?? this.min;
    this.rangeEnd = this.data.rangeEnd ?? this.max;
  }

  onRangeChange() {
    this.valueChange.emit({ start: this.rangeStart, end: this.rangeEnd });
  }
}
