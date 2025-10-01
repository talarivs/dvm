import { CommonModule, Location } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterModule } from '@angular/router';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { KeycloakService } from 'keycloak-angular';

@Component({
  selector: 'app-nested-side-navbar',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatTooltipModule,
    RouterModule,
  ],
  templateUrl: './nested-side-navbar.component.html',
  styleUrl: './nested-side-navbar.component.scss',
})
export class NestedSideNavbarComponent {
  isCollapsed = true;
  windowWidth = window.innerWidth;
  username!: string;

  menuItems: any[] = [];
  expandedMenuItems = new Set<string>();

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    private keycloakService: KeycloakService,
    private location: Location // Inject Location service
  ) {}

  async ngOnInit(): Promise<void> {
    const isLoggedIn = await this.keycloakService.isLoggedIn();
    if (isLoggedIn) {
      const userDetails = await this.keycloakService.loadUserProfile();
      this.username =
        `${userDetails?.firstName} ${userDetails?.lastName}`.trim() || 'user';
    }
    this.loadSidenavConfig();
  }

  async logout(): Promise<void> {
    await this.keycloakService.logout(window.location.origin);
    localStorage.clear();
  }

  loadSidenavConfig() {
    // This will be updated to point to the new config file
    this.http
      .get<any[]>('assets/side-navbar-config/nested-sidenav.config.json')
      .subscribe((data) => {
        this.menuItems = data;
        this.menuItems.forEach(item => {
          if (item.apiUrl) {
            this.loadSubMenuItems(item);
          }
        });
      });
  }

  loadSubMenuItems(parentItem: any) {
    console.log('parentItem', parentItem);
    // The `getApi` service is expected to handle payload construction from the parentItem.
    // Passing empty object for filters as this menu doesn't depend on other active filters.
    this.configService.getApi(parentItem.apiUrl, {}, parentItem, parentItem.method)
      .subscribe(response => {
        const workflowNames = response.data || [];
        parentItem.children = workflowNames.map((name: string) => ({
          name: name,
          path: parentItem.path, // Main path
          queryParams: { workflowName: name } // Sub-path as query param
        }));
      });
  }

  toggleSubMenu(item: any): void {
    if (this.expandedMenuItems.has(item.name)) {
      // If already expanded, close it
      this.expandedMenuItems.delete(item.name);
    } else {
      // If not expanded, close all others and open this one
      this.expandedMenuItems.clear(); // Close all other submenus
      this.expandedMenuItems.add(item.name); // Open the clicked submenu
    }
  }

  isSubMenuExpanded(item: any): boolean {
    return this.expandedMenuItems.has(item.name);
  }

  goBack(): void {
    this.location.back();
  }

  toggleSidebar() {
    this.isCollapsed = !this.isCollapsed;
  }

  selectWorkflow(workflowName: string): void {
    // First, clear all existing filters
    this.globalFilterService.clearAllFilters();

    // Then, update the workflowName
    this.globalFilterService.updateFilterSelection('workflowName', [workflowName], true);
  }
}
