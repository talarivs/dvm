import { NgStyle } from '@angular/common';
import { Component, Input, input, OnInit } from '@angular/core';
import { Data } from '@angular/router';

@Component({
  selector: 'app-number-stats',
  imports: [NgStyle],
  templateUrl: './number-stats.component.html',
  styleUrl: './number-stats.component.scss'
})
export class NumberStatsComponent {
@Input() data!:any;

}
