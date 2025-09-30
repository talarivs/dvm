import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatSidenavModule } from '@angular/material/sidenav';
import { GlobalFilterComponent } from '../../global-components/global-filter/global-filter.component';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-side-navbar',
  standalone: true,
  imports: [
    CommonModule,
    GlobalFilterComponent,
    MatIconModule
  ],
  templateUrl: './side-navbar.component.html',
  styleUrl: './side-navbar.component.scss',
})
export class SideNavbarComponent implements OnInit {
  filters: any;

  constructor() {}

  ngOnInit(): void {
    this.loadFilters();
  }

  loadFilters() {
    this.filters = { layout: 'columns',year_filter:false
 };
  }
}