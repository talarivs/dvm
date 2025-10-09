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
import { MatMenuModule } from '@angular/material/menu';
import { CdkOverlayOrigin, CdkConnectedOverlay, ConnectedPosition } from '@angular/cdk/overlay';
import { OverlayModule } from '@angular/cdk/overlay';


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
    MatMenuModule,
    OverlayModule,
    CdkOverlayOrigin,
    CdkConnectedOverlay
  ],
  templateUrl: './nested-side-navbar.component.html',
  styleUrl: './nested-side-navbar.component.scss',
})
export class NestedSideNavbarComponent {
  isCollapsed = false;
  windowWidth = window.innerWidth;
  username!: string;

  menuItems: any[] = [];
  expandedMenuItems = new Set<string>();

  hoveredChild: any = null; // Currently hovered menu item
  hoveredDeam: any = null;  // Currently hovered deam (nested level)
  isOverlayHovered: boolean = false;
  private hideOverlayTimer: any;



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
    this.configService
      .getSidenavConfig('nested-sidenav.config.json')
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
  if (parentItem.name === 'Get Record') {
    this.configService.getApi(parentItem.apiUrl, {}, parentItem, parentItem.method).subscribe(response => {
      const entities = Object.keys(response);
      parentItem.children = entities.map((entityName: string) => {
        const deams = response[entityName];
        const child: any = {
          name: entityName,
          path: parentItem.path,
          queryParams: { entity: entityName }
        };

        // Only add deams if there is at least one with a proper name
        if (deams && deams.length > 0) {
          const namedDeams = deams.filter((deam: any) => !!deam.name);
          if (namedDeams.length > 0) {
            child.deams = namedDeams.map((deam: any) => ({
              name: deam.name,
              path: child.path,
              queryParams: { entity: entityName, deam: deam.name },
              requestParams:{uuid: deam.uuid }
            }));
          }
        }

        return child;
      });
    });
  } else {
    // Existing logic for other items
    this.configService.getApi(parentItem.apiUrl, {}, parentItem, parentItem.method)
      .subscribe(response => {
        const items = (Array.isArray(response) && response[0]?.data) || response?.data || [];
        parentItem.children = items.map((name: string) => ({
          name: name,
          path: parentItem.path,
          queryParams: { workflowName: name }
        }));
      });
  }
}


  toggleSubMenu(item: any): void {
    if (this.expandedMenuItems.has(item.name)) {
      this.expandedMenuItems.delete(item.name);
    } else {
      this.expandedMenuItems.clear();
      this.expandedMenuItems.add(item.name);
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
    this.globalFilterService.clearAllFilters();
    this.globalFilterService.updateFilterSelection('workflowName', [workflowName], true);
  }

  // selectEntity(queryParams: any): void {
  //   this.globalFilterService.clearAllFilters();
  //   if (queryParams.entity) { // Use 'entity' as the key
  //     this.globalFilterService.updateFilterSelection('entity', [queryParams.entity], true);
  //   }
  //   if (queryParams.deam) {
  //     this.globalFilterService.updateFilterSelection('filterName', [queryParams.deam], true);
  //   }
  //   if (queryParams.uuid) {
  //     this.globalFilterService.updateFilterSelection('uuid', [queryParams.uuid], true);
  //   }
  // }

  selectEntity(deam: any): void {
  this.globalFilterService.clearAllFilters();

  if (deam.queryParams.entity) { // Use 'entity' as the key
    this.globalFilterService.updateFilterSelection('entity', [deam.queryParams.entity], true);
  }
  if (deam.queryParams.deam) {
    this.globalFilterService.updateFilterSelection('filterName', [deam.queryParams.deam], true);
  }
  // API params
  if (deam.requestParams?.uuid) {
    this.globalFilterService.updateFilterSelection('uuid', [deam.requestParams.uuid], false);
  }
}


  getDeamNames(child: any): string {
  return child.deams?.map((d: any) => d.name).join(', ') || child.name;
}

onChildMouseEnter(child: any) {
  clearTimeout(this.hideOverlayTimer);
  // console.log('Hover enter:', child.name, child.deams);
  this.hoveredChild = child;
}

onChildMouseLeave() {
  // Delay closing to allow mouse to move into overlay
  this.hideOverlayTimer = setTimeout(() => {
    if (!this.isOverlayHovered) {
      this.hoveredChild = null;
    }
  }, 100);
}

onOverlayMouseEnter() {
  clearTimeout(this.hideOverlayTimer);
  this.isOverlayHovered = true;
}

onOverlayMouseLeave() {
  this.isOverlayHovered = false;
  this.hoveredChild = null;
}


}