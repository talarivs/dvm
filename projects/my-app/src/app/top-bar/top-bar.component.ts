import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { OverlayModule } from '@angular/cdk/overlay';
import { KeycloakService } from 'keycloak-angular';

interface MenuItem {
  name: string;
  icon: string;
  path: string;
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
  username: string | undefined;

  menu: Menu = {
    'Product Health': [
      { name: 'Product Metrics', icon: 'bar_chart', path: '/product-metrics' },
      { name: 'Simulate', icon: 'trending_up', path: '/simulate' },
      { name: 'KBF Survey', icon: 'list_alt', path: '/survey' },
      { name: 'Audit Survey', icon: 'check_circle', path: '/audit' },
    ],
    'Ideation': [
      { name: 'AOP Planning', icon: 'assessment', path: 'ideation/aop' },
      { name: 'Sim Planning', icon: 'event_note', path: 'ideation/simulation' },
      { name: 'Ideas Hopper', icon: 'lightbulb', path: 'ideation/ideation' },
    ],
    'Current Projects': [
      { name: 'Project List', icon: 'folder_open', path: '/current-projects/project-list' },
      { name: 'Spend Analysis', icon: 'request_quote', path: '/current-projects/' },
      { name: 'AOP Management', icon: 'sync', path: '/current-projects/aopmgmnt' },
    ],
    'Product Improvement': [
      { name: 'Impact Simulation', icon: 'stacked_line_chart', path: '/' },
      { name: 'Impact Tracking', icon: 'track_changes', path: '/' },
    ],
  };

  constructor(
    private router: Router,
    private keycloakService: KeycloakService,
    private cdr: ChangeDetectorRef
  ) {}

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
    this.hoveredMenu = null;
    this.router.navigate([path]);
    this.cdr.detectChanges();
  }

  navigateSection(key: string) {
    const first = this.menu[key]?.[0];
    if (first?.path) {
      this.hoveredMenu = null;
      this.router.navigate([first.path]);
      this.cdr.detectChanges();
    }
  }

  onMouseEnter(key: string) {
    this.hoveredMenu = key;
    this.cdr.detectChanges();
  }

  onMouseLeave() {
    this.hoveredMenu = null;
    this.cdr.detectChanges();
  }

  async logout(): Promise<void> {
    await this.keycloakService.logout(window.location.origin);
    localStorage.clear();
  }
}