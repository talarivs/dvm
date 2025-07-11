import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ConfigService } from '../../shared-services/config.service';
import { HttpClient } from '@angular/common/http';
import { GlobalDropdownComponent } from "../global-dropdown/global-dropdown.component";


@Component({
  selector: 'app-global-filter',
  imports: [CommonModule, MatFormFieldModule, MatSelectModule, FormsModule, ReactiveFormsModule, GlobalDropdownComponent],
  templateUrl: './global-filter.component.html',
  styleUrl: './global-filter.component.scss'
})
export class GlobalFilterComponent {
  @Input() data!: any;
  regions = new FormControl('');

  filters:any;

  constructor(
    private http: HttpClient,
    private configService : ConfigService
  ) { }


  ngOnInit(): void {
    this.configService.getConfig('assets/customer-sales-dropdown-config/filter-config.json').subscribe({
      next: (value) => {
        this.filters = value;
      },
      error:(err) => {
        
      },
    })
   
  }
}
