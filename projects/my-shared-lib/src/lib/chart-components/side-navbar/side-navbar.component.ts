import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-side-navbar',
  imports: [CommonModule, MatIconModule, MatSidenavModule, MatToolbarModule, MatListModule, MatTooltipModule,RouterModule],
  templateUrl: './side-navbar.component.html',
  styleUrl: './side-navbar.component.scss'
})
export class SideNavbarComponent {

  isExpanded = true;
  showSubmenu: boolean = false;
  isShowing = false;
  showSubSubMenu: boolean = false;
  isCollapsed = true;
  windowWidth = window.innerWidth;

  menuItems: any[] = [];

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadSidenavConfig();
  }

  loadSidenavConfig() {
    this.http.get<any[]>('assets/side-navbar-config/sidenav.config.json').subscribe(data => {
      this.menuItems = data;
    });
  }

  toggleSidebar() {
    this.isCollapsed = !this.isCollapsed;
  }

  mouseenter() {
    if (!this.isExpanded) {
      this.isShowing = true;
    }
  }
  mouseleave() {
    if (!this.isExpanded) {
      this.isShowing = false;
    }
  }

  Logout() {
    // this.keycloak.logout();
  }
}