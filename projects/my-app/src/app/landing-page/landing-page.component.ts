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
  constructor(private router: Router, private service: ConfigService) { }

  isPinned = false;

  onQuadrantEnter(name: string) {
    // Always activate hovered quadrant
    this.showMenu(name);

    // If already pinned, keep it pinned but switch to new quadrant
    if (this.isPinned) {
      this.isPinned = true;
    }
  }

  onQuadrantClick(name: string, event: MouseEvent) {
    event.stopPropagation();

    if (this.isPinned && this.selectedLabel === name) {
      // Clicking same pinned menu closes it
      this.isPinned = false;
      this.menuVisible = false;
    } else {
      // Pin the new menu
      this.isPinned = true;
      this.showMenu(name);
    }
  }

  onMouseLeave() {
    if (this.isPinned) return; // don’t hide if pinned
    this.hideMenuTimer = setTimeout(() => {
      this.menuVisible = false;
    }, 200);
  }

  onMenuEnter() {
    if (this.hideMenuTimer) {
      clearTimeout(this.hideMenuTimer);
    }
  }

  private showMenu(name: string) {
    this.menu = this.service.getMenuItems();
    if (this.hideMenuTimer) {
      clearTimeout(this.hideMenuTimer);
    }
    this.selectedLabel = name;
    this.menuVisible = true;

    switch (name) {
      case 'Product Health':
        this.menuPosition = 'top-left';
        break;
      case 'Ideation':
        this.menuPosition = 'top-right';
        break;
      case 'Product Improvement':
        this.menuPosition = 'bottom-left';
        break;
      case 'Current Projects':
        this.menuPosition = 'bottom-right';
        break;
    }
  }



  navigate(path: string) {
    this.menuVisible = false;
    this.router.navigate([path]); // Angular Router navigation
  }
}
