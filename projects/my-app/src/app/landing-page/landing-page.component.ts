import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { SideNavbarComponent } from '../../../../my-shared-lib/src/lib/chart-components/side-navbar/side-navbar.component';
import { ConfigService } from '../../../../my-shared-lib/src/lib/shared-services/config.service';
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
  menu: any;

  constructor(private router: Router,private service:ConfigService) {}

  onQuadrantEnter(name: string) {
    this.menu=this.service.getMenuItems();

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
