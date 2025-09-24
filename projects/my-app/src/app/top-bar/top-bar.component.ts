import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { OverlayModule } from '@angular/cdk/overlay';
import { KeycloakService } from 'keycloak-angular';
import { filter } from 'rxjs';

// Allow optional children for nested submenus
interface MenuItem {
  name: string;
  icon: string;
  path: string;
  children?: MenuItem[]; // <-- added
}

interface Menu {
  [key: string]: MenuItem[];
}

@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatToolbarModule, OverlayModule],
  templateUrl: './top-bar.component.html',
  styleUrls: ['./top-bar.component.scss']
})
export class TopBarComponent {
  hoveredMenu: string | null = null;
  hoveredSubMenu: string | null = null; // For nested hover
  username: string | undefined;
  private menuTimeout: any;
  private isMenuAreaActive: boolean = false; // New flag to track if mouse is within the menu area
  isLandingPage: boolean = false;
  currentRoute: string = ''; // Variable to track the current route

  menu: Menu = {
    'Product Health': [
      { name: 'Product Metrics', icon: 'bar_chart', path: '/product-metrics' },
      { name: 'Simulate', icon: 'trending_up', path: '/simulate',
        children: [
          { name: 'Simulate 1.0', icon: 'trending_up', path: '/simulate' },
          { name: 'Simulate 2.0', icon: 'trending_up', path: '/simulate2' }
        ]
       },
      { name: 'KBF Survey', icon: 'list_alt', path: '/survey' },
      { name: 'Audit Survey', icon: 'check_circle', path: '/audit' },
    ],
    'Ideation': [
      { name: 'Ideas Hopper', icon: 'lightbulb', path: '/ideas-hopper' },
      { name: 'Sim Planning', icon: 'event_note', path: '/sim-planning' },
      { name: 'AOP Planning', icon: 'assessment', path: '/aop-planning' },
    ],
    'Current Projects': [
      { name: 'Project List', icon: 'folder_open', path: '/project-list' },
      { name: 'AOP Management', icon: 'sync', path: '/aop-mgmnt' },
      {
        name: 'Spend Analysis', icon: 'request_quote', path: '/spend-analysis',
        children: [
          { name: 'Spend Analysis Summary', icon: 'dashboard', path: '/spend-analysis' },
          { name: 'Spend Analysis Projects', icon: 'dashboard', path: '/spend-analysis-view' },
        ]
      },
    ],
    'Product Improvement': [
      { name: 'Impact Simulation', icon: 'stacked_line_chart', path: '/' },
      { name: 'Improvement Tracking', icon: 'track_changes', path: '/impr-tracking',
         children: [
          { name: 'Improvement Tracking', icon: 'track_changes', path: '/impr-tracking' },
          {name:'Set Future Expectations', icon: 'trending_up', path: '/set-future-expectations' }
        ]
       },
    ],
  };

  // Create a routeMap that maps each route (including submenus) to its main menu key
  routeMap: { [key: string]: string } = {};

  constructor(
    private router: Router,
    private keycloakService: KeycloakService,
    private cdr: ChangeDetectorRef
  ) {
    // Generate the routeMap dynamically by iterating over the menu
    Object.keys(this.menu).forEach(mainMenu => {
      this.menu[mainMenu].forEach(item => {
        this.routeMap[item.path] = mainMenu; // Map each path to its main menu
        if (item.children) {
          // If the item has children, map each child path as well
          item.children.forEach(child => {
            this.routeMap[child.path] = mainMenu;
          });
        }
      });
    });

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.isLandingPage =
          event.urlAfterRedirects === '/' ||
          event.urlAfterRedirects === '/landing-page';
        this.currentRoute = event.urlAfterRedirects || ''; 
        console.log('Current Route:', this.currentRoute); // Log to verify route
      });
  }

  // Function to check if the current route matches the routeMap entry for this menu
  isActive(mainMenu: string): boolean {
    console.log('Checking main menu:', mainMenu, 'for route:', this.currentRoute);
    // Check if the current route is mapped to this menu
     console.log('Route map:', this.routeMap); 
    return this.routeMap[this.currentRoute] === mainMenu;
   // Log the routeMap for debugging 
  }

  async ngOnInit(): Promise<void> {
    const isLoggedIn = await this.keycloakService.isLoggedIn();
    if (isLoggedIn) {
      const userDetails = await this.keycloakService.loadUserProfile();
      this.username = `${userDetails?.firstName} ${userDetails?.lastName}`.trim() || 'User';
    }
  }

  get menuKeys() {
    return Object.keys(this.menu);
  }

  navigate(path: string) {
    if (this.menuTimeout) {
      clearTimeout(this.menuTimeout);
    }
    this.hoveredMenu = null;
    this.hoveredSubMenu = null;
    this.router.navigate([path]);
    this.cdr.detectChanges();
  }

  navigateSection(key: string) {
    if (this.menuTimeout) {
      clearTimeout(this.menuTimeout);
    }
    const first = this.menu[key]?.[0];
    if (first?.path) {
      this.hoveredMenu = null;
      this.hoveredSubMenu = null;
      this.router.navigate([first.path]);
      this.cdr.detectChanges();
    }
  }

  onMouseEnter(key: string) {
    this.hoveredMenu = key;
    this.isMenuAreaActive = true;
    this.cdr.detectChanges();
  }

  onMouseLeave() {
    this.isMenuAreaActive = false;
    this.menuTimeout = setTimeout(() => {
      if (!this.isMenuAreaActive) {
        this.hoveredMenu = null;
        this.hoveredSubMenu = null;
        this.cdr.detectChanges();
      }
    }, 200);
  }

  onSubmenuContainerMouseEnter() {
    if (this.menuTimeout) {
      clearTimeout(this.menuTimeout);
    }
    this.isMenuAreaActive = true; // Mouse entered submenu container
  }

  onSubmenuContainerMouseLeave() {
    this.isMenuAreaActive = false; // Mouse left submenu container
    this.menuTimeout = setTimeout(() => {
      if (!this.isMenuAreaActive) { // Only close if mouse is not in any part of the menu area
        this.hoveredMenu = null;
        this.hoveredSubMenu = null;
        this.cdr.detectChanges();
      }
    }, 200);
  }

  async logout(): Promise<void> {
    await this.keycloakService.logout(window.location.origin);
    localStorage.clear();
  }
}
