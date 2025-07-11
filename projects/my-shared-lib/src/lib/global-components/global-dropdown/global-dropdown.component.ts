import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ConfigService } from '../../shared-services/config.service';

@Component({
  selector: 'app-global-dropdown',
   imports: [CommonModule,MatFormFieldModule, MatSelectModule, FormsModule, ReactiveFormsModule],
  templateUrl: './global-dropdown.component.html',
  styleUrl: './global-dropdown.component.scss'
})
export class GlobalDropdownComponent {
  @Input() data: any
  regions = new FormControl('');
  options!:any;

  regionList: any[] = [];

  constructor(private http: HttpClient,
    private configService: ConfigService
  ) { }


  ngOnInit(): void {
    this.configService.getConfig(this.data?.apiUrl).subscribe({
      next: (value) => {
        this.options = value?.data;
      },
      error:(err) => {       
      },
    })
    
  }
}
