import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { OverlayModule } from '@angular/cdk/overlay';
import { KeycloakService } from 'keycloak-angular';
import { filter } from 'rxjs';
import { ConfigService } from '../../../../my-shared-lib/src/lib/shared-services/config.service';

// Allow optional children for nested submenus
interface MenuItem {
  name: string;
  icon: string;
  path: string;
  children?: MenuItem[]; // <-- added
}

import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';

interface Menu {
  [key: string]: MenuItem[];
}
interface Notification {
  id: number;
  message: string;
  icon: string;
  read: boolean;
}
@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule,
    MatToolbarModule,
    OverlayModule,
    MatMenuModule,
    MatBadgeModule,
  ],
  templateUrl: './top-bar.component.html',
  styleUrls: ['./top-bar.component.scss'],
})
export class TopBarComponent {
  hoveredMenu: string | null = null;
  hoveredSubMenu: string | null = null; // For nested hover
  username: string | undefined;
  private menuTimeout: any;
  private isMenuAreaActive: boolean = false; // New flag to track if mouse is within the menu area
  isLandingPage: boolean = false;
  currentRoute: string = ''; // Variable to track the current route
  hoveredChildMenu: string | null = null;
  menu: any;
  filteredMenu: any = {};
  // Create a routeMap that maps each route (including submenus) to its main menu key
  routeMap: { [key: string]: string } = {};
  allowedPaths: any;
  quarterYear = '';

  notifications: Notification[] = [];

  private mapRoutesRecursive(menuItems: MenuItem[], mainMenu: string) {
    menuItems.forEach((item) => {
      this.routeMap[item.path] = mainMenu;
      if (item.children) {
        this.mapRoutesRecursive(item.children, mainMenu);
      }
    });
  }
  constructor(
    private router: Router,
    private keycloakService: KeycloakService,
    private cdr: ChangeDetectorRef,
    private service: ConfigService
  ) {
    this.menu = this.service.getMenuItems();
    this.getQuarter();
    Object.keys(this.menu).forEach((mainMenu) => {
      this.mapRoutesRecursive(this.menu[mainMenu], mainMenu);
    });

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.isLandingPage =
          event.urlAfterRedirects === '/' ||
          event.urlAfterRedirects === '/landing-page';

        this.currentRoute = event.urlAfterRedirects || '';

        // AUTO-SET PDF KEY BASED ON ROUTE
        const pdfKey = this.findPdfKeyForRoute(this.currentRoute);
        if (pdfKey) {
          localStorage.setItem('key', pdfKey);
        }
      });
  }
  onNotificationClick(notification: Notification): void {
  console.log('Notification clicked:', notification);

  // Mark as read locally
  notification.read = true;

  // Optional: call API again if you want refreshed list
  this.service.getNotification().subscribe({
    next: (res: any) => {
      console.log('API response:', res);

      // Map fresh data if backend sends updated status
      this.notifications = res.data || [];

      this.cdr.detectChanges();
    },
    error: (err) => console.error('API error:', err)
  });
}


  getUnreadNotificationCount(): number {
    return this.notifications.filter((n) => !n.read).length;
  }

  getQuarter() {
    this.service.getQuadrant().subscribe((data: any) => {
      this.quarterYear = data.quarterYear;
    });
  }
  findPdfKeyForRoute(route: string): string | null {
    const checkRecursive = (items: any[]): string | null => {
      for (const item of items) {
        if (item.path === route && item.pdfkey) {
          return item.pdfkey;
        }
        if (item.children) {
          const childResult = checkRecursive(item.children);
          if (childResult) return childResult;
        }
      }
      return null;
    };

    for (const key of Object.keys(this.menu)) {
      const result = checkRecursive(this.menu[key]);
      if (result) return result;
    }

    return null;
  }

  // Function to check if the current route matches the routeMap entry for this menu
  isActive(mainMenu: string): boolean {
    return this.routeMap[this.currentRoute] === mainMenu;
  }

  // async ngOnInit(): Promise<void> {
  //   const isLoggedIn = await this.keycloakService.isLoggedIn();
  //   if (isLoggedIn) {
  //     const userDetails = await this.keycloakService.loadUserProfile();
  //     this.username = `${userDetails?.firstName} ${userDetails?.lastName}`.trim() || 'User';
  //   }

  //   const token: any = this.keycloakService.getKeycloakInstance().tokenParsed;

  //   // // Realm roles
  //   // const realmRoles = token.realm_access?.roles || [];

  //   // // Client roles
  //   // const clientId = 'your-angular-client-id';   // change to your client name in Keycloak
  //   // const clientRoles = token.resource_access?.[clientId]?.roles || [];

  //   // console.log('Realm roles:', realmRoles);
  //   // console.log('Client roles:', clientRoles); 
  //   const email =
  //     this.keycloakService.getKeycloakInstance().idTokenParsed?.['email'];
  //   this.service.getRole(email).subscribe((role: any) => {
  //     this.service.getMenu(role).subscribe((menu: any) => {
  //       this.allowedPaths = menu;
  //       this.filteredMenu = this.filterMenu(this.menu);
  //     })
  //   });
  // }

  async ngOnInit(): Promise<void> {
  const isLoggedIn = await this.keycloakService.isLoggedIn();
  if (isLoggedIn) {
    const userDetails = await this.keycloakService.loadUserProfile();
    this.username = `${userDetails?.firstName} ${userDetails?.lastName}`.trim() || 'User';
  }

  const email =
    this.keycloakService.getKeycloakInstance().idTokenParsed?.['email'];

  this.service.getRole(email).subscribe((role: any) => {
    this.service.getMenu(role).subscribe((menu: any) => {
      this.allowedPaths = menu;
      this.filteredMenu = this.filterMenu(this.menu);
    });
  });

  // 👇 ADD THIS BLOCK RIGHT HERE
  this.loadNotifications();
}


loadNotifications() {
  this.service.getNotification().subscribe({
    next: (res: any) => {
      this.notifications = res.data || [];
      this.cdr.detectChanges();
    },
    error: (err) => console.error('Notification load error', err)
  });
}


  filterMenu(menu: any): any {
    const allowed = this.allowedPaths;

    const normalize = (path: string) =>
      path?.startsWith("/") ? path : "/" + path;

    const filterRecursive = (items: any[]): any[] => {
      return items
        .filter(item => !item.path || allowed.includes(normalize(item.path)))
        .map(item => ({
          ...item,
          children: item.children ? filterRecursive(item.children) : null
        }))
        .filter(item => !Array.isArray(item.children) || item.children.length > 0);
    };

    const result: any = {};
    for (const key of Object.keys(menu)) {
      result[key] = filterRecursive(menu[key]);
    }
    return result;
  }


  get menuKeys() {
    return Object.keys(this.menu);
  }

  navigate(path: string, key: string) {
    if (this.menuTimeout) {
      clearTimeout(this.menuTimeout);
    }
    this.hoveredMenu = null;
    this.hoveredSubMenu = null;
    this.router.navigate([path]);
    this.cdr.detectChanges();
    localStorage.setItem("key", key)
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
        this.hoveredChildMenu = null;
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
        this.hoveredChildMenu = null;
        this.cdr.detectChanges();
      }
    }, 200);
  }

  async logout(): Promise<void> {
    await this.keycloakService.logout(window.location.origin);
    localStorage.clear();
  }
  openHelpPdf() {
    let key: any = localStorage.getItem("key") || 'home'

    if (this.currentRoute == '/landing-page') {
      key = 'home';
    }

    this.service.getPdf(key).subscribe((blob: Blob) => {
      const url = window.URL.createObjectURL(blob);

      // Open in new tab
      window.open(url, '_blank');

      // Download as well
      // const a = document.createElement('a');
      // a.href = url;
      // a.download = `${this.key}.pdf`;
      // a.click();
      // window.URL.revokeObjectURL(url);
    });
  }

}
