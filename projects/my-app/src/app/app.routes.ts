import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { AuthGuard } from './shared/guards/auth.guard';
import { SurveyComponent } from './product-health/survey/survey.component';
import { AuditComponent } from './product-health/audit/audit.component';
import { NotFoundComponent } from './not-found/not-found.component';
import { ConfigFormComponent } from '../../../my-shared-lib/src/lib/global-components/config-form/config-form.component';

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
    data: { configFile: 'product-health/product-metrics.json' },
    canActivate: [AuthGuard],
  },
  {
    path: 'simulate',
    component: DashboardComponent,
    data: { configFile: 'product-health/simulate.json' },
    canActivate: [AuthGuard],
  },
  {
    path: 'survey',
    component: SurveyComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'audit',
    component: AuditComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'simulate',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'simulate.json' },
  },
  {
    path: 'simulate2',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'product-health/simulate2.json' },
  },
  {
    path: 'impr-tracking-a-a',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'product-health/impr-tracking/impr-tracking.json' },
  },
  {
    path: 'impact-on-phi-a-a',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'product-health/impr-tracking/impact-on-phi.json' },
  },
  {
    path: 'project-list',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'current-projects/projectlist.json' },
  },
  {
    path: 'aop-mgmnt',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'current-projects/aop-mgmnt.json' },
  },
  {
    path: 'set-future-expectations',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'product-imprvmnt/impr-tracking/set-future-expectations.json' },
  },
  {
    path: 'spend-analysis-overall',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'current-projects/spend-analysis-summary-overall.json' },
  },
   {
    path: 'spend-analysis-detailed',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'current-projects/spend-analysis-summary-detailed.json' },
  },
  {
    path: 'spend-analysis-view',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'current-projects/spend-analysis-view.json' },
  },
  {
    path: 'aop-planning',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'ideation/aop-planning.json' },
  },
  {
    path: 'sim-planning',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'ideation/sim-planning.json' },
  },
  {
    path: 'ideas-hopper',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'ideation/ideas-hopper.json' },
  },

  {
    path: 'spend-effectiveness',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'product-imprvmnt/spend-effectiveness.json' },
  },
  {
    path: 'spend-allocation',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'product-imprvmnt/spend-allocation.json' },
  },
  {
    path: 'impr-tracking-a-e',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'product-imprvmnt/impr-tracking/impr-tracking.json' },
  },
  {
    path: 'impact-on-phi-a-e',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'product-imprvmnt/impr-tracking/impact-on-phi.json' },
  },
  {
    path: 'config',
    component: ConfigFormComponent,
    canActivate: [AuthGuard],
  },

  {
    path: '**',
    redirectTo: 'not-found',
  },
  {
    path: 'not-found',
    component: NotFoundComponent
  },
];
