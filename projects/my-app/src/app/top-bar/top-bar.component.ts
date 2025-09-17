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
  menu: Menu = {
    'Product Health': [
      { name: 'Product Metrics', icon: 'bar_chart', path: '/product-metrics' },
      { name: 'Simulate', icon: 'trending_up', path: '/simulate',
        children: [
          { name: 'Simulate 1.0', icon: 'trending_up', path: '/simulate' },
          { name: 'Simulate 2.0', icon: 'trending_up', path: '/simulate2' },
        ]
       },
      { name: 'KBF Survey', icon: 'list_alt', path: '/survey' },
      { name: 'Audit Survey', icon: 'check_circle', path: '/audit' },
     
    ],
    'Ideation': [
      { name: 'AOP Planning', icon: 'assessment', path: '/aop-planning' },
      { name: 'Sim Planning', icon: 'event_note', path: '/sim-planning' },
      { name: 'Ideas Hopper', icon: 'lightbulb', path: '/ideas-hopper' },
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
      { name: 'Improvement Tracking', icon: 'track_changes', path: '/impr-tracking' },
    ],
  };

  constructor(
    private router: Router,
    private keycloakService: KeycloakService,
    private cdr: ChangeDetectorRef

  ) {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.isLandingPage =
          event.urlAfterRedirects === '/' ||
          event.urlAfterRedirects === '/landing-page';
      });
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
    if (this.menuTimeout) {
      clearTimeout(this.menuTimeout);
    }
    this.hoveredMenu = key;
    this.isMenuAreaActive = true; // Mouse entered main menu item
    this.cdr.detectChanges();
  }

  onMouseLeave() {
    this.isMenuAreaActive = false; // Mouse left main menu item
    this.menuTimeout = setTimeout(() => {
      if (!this.isMenuAreaActive) { // Only close if mouse is not in any part of the menu area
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
