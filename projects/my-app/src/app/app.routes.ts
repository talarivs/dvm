import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { AuthGuard } from './shared/guards/auth.guard';
import { LandingPageComponent } from './landing-page/landing-page.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'landing-page',
    pathMatch: 'full',
  },
  {
    path: 'landing-page',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'landing-page.json' },
  },
  {
    path: 'product-metrics',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'product-metrics.json' },
  },
  {
    path: 'simulate',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'simulate.json' },
  },
  {
    path: 'project-list',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'projectlist.json' },
  },
  {
    path: 'aop-mgmnt',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'aop-mgmnt.json' },
  },
  {
    path: 'spend-analysis',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'spend-analysis.json' },
  },
  {
    path: 'spend-analysis-view',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'spend-analysis-view.json' },
  },
  {
    path: 'aop-planning',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'aop-planning.json' },
  },
  {
    path: '**',
    redirectTo: 'landing-page',
  },
];
