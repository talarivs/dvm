import { Component, Input } from '@angular/core';
import { MatRadioModule } from '@angular/material/radio';

@Component({
  selector: 'lib-radio-group',
  imports: [MatRadioModule],
  templateUrl: './radio-group.component.html',
  styleUrl: './radio-group.component.scss'
})
export class RadioGroupComponent {
@Input() data:any;
selectedFilter: string = '=0';  // default
  selectFilter(filter: string) {
    this.selectedFilter = filter;
  }
}