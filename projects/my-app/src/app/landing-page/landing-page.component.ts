import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { SideNavbarComponent } from '../../../../my-shared-lib/src/lib/chart-components/side-navbar/side-navbar.component';
// import { GlobalFilterComponent } from '../../../components/global-filter/global-filter.component';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule, MatIconModule, SideNavbarComponent],
  templateUrl: './landing-page.component.html',
  styleUrls: ['./landing-page.component.scss'],
})
export class LandingPageComponent {
  menuVisible = false;
  selectedLabel: any;
  private hideMenuTimer: any;
  menuPosition: string = 'top-right';
  menu: any = {
    'Product Health': [
      { name: 'Product Metrics', icon: 'bar_chart', path: '/product-metrics' },
      { name: 'Simulate', icon: 'trending_up', path: '/simulate' },
      { name: 'Simulate 2.0', icon: 'trending_up', path: '/simulate2' },
      { name: 'KBF Survey', icon: 'list_alt', path: '/survey' },
      { name: 'Audit Survey', icon: 'check_circle', path: '/audit' },
    ],
    Ideation: [
      { name: 'AOP Planning', icon: 'assessment', path: '/aop-planning' },
      { name: 'Sim Planning', icon: 'event_note', path: '/sim-planning' },
      { name: 'Ideas Hopper', icon: 'lightbulb', path: '/ideas-hopper' },
    ],
    'Current Projects': [
      {
        name: 'Project List',
        icon: 'folder_open',
        path: '/project-list',
      },
      {
        name: 'Spend Analysis',
        icon: 'request_quote',
        path: '/spend-analysis',
      },
      {
        name: 'AOP Management',
        icon: 'sync',
        path: '/aop-mgmnt',
      },
    ],
    'Product Improvement': [
      {
        name: 'Impact Simulation',
        icon: 'stacked_line_chart',
        path: '/',
      },
      { name: 'Impact Tracking', icon: 'track_changes', path: '/' },
    ],
  };

  constructor(private router: Router) {}

  onQuadrantEnter(name: string) {
    if (this.hideMenuTimer) {
      clearTimeout(this.hideMenuTimer);
    }
    this.selectedLabel = name;
    this.menuVisible = true;
    if (name === 'Product Health') {
      this.menuPosition = 'top-left';
    } else if (name === 'Ideation') {
      this.menuPosition = 'top-right';
    } else if (name === 'Product Improvement') {
      this.menuPosition = 'bottom-left';
    } else if (name === 'Current Projects') {
      this.menuPosition = 'bottom-right';
    }
  }

  onMouseLeave() {
    this.hideMenuTimer = setTimeout(() => {
      this.menuVisible = false;
    }, 200);
  }

  onMenuEnter() {
    if (this.hideMenuTimer) {
      clearTimeout(this.hideMenuTimer);
    }
  }

  navigate(path: string) {
    this.menuVisible = false;
    this.router.navigate([path]); // Angular Router navigation
  }
}
