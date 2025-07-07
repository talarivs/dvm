import { CommonModule } from '@angular/common';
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

  mouseenter() {
    if (!this.isExpanded) {
      this.isShowing = true;
    }
  }
  menuItems = [
    { name: 'Sales Overview', icon: 'bar_chart', path: "/sales-overview" },
    // { name: 'Revenue Growth', icon: 'query_stats', path: "/revenue-growth" },
    { name: 'Product Health', icon: 'query_stats', path: "/product-health" }
    
  ];
  toggleSidebar() {
    this.isCollapsed = !this.isCollapsed;
  }
  mouseleave() {
    if (!this.isExpanded) {
      this.isShowing = false;
    }
  }
   Logout(){
    {
      // this.keycloak.logout()
    }
  }
}