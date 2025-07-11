import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'app-global-dropdown',
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatSelectModule,
    FormsModule,
    ReactiveFormsModule
  ],
  templateUrl: './global-dropdown.component.html',
  styleUrl: './global-dropdown.component.scss'
})
export class GlobalDropdownComponent {
  @Input() data: any;
  @Output() filterChanged = new EventEmitter<any>();

  options: any[] = [];
  selected: any[] = [];


  selectedDropdownList: { [key: string]: any[] } = {};

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {}

  ngOnInit(): void {
    this.configService.getConfig(this.data?.apiUrl).subscribe({
      next: (res) => {
        this.options = res?.data || [];
      },
      error: (err) => {
        console.error(err);
      }
    });
  }

  onChange(): void {
    if (this.data && this.data.key) {
      this.globalFilterService.updateFilterSelection(this.data.key, this.selected);

    }
  }
}
