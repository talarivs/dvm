import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { AuthGuard } from './shared/guards/auth.guard';
// Using custom override - bar chart with pink/red color
import { BarChartComponent } from '@custom';
import { ChatComponent } from '../../../../libs/shared/libraries/generic-shared-library/src/lib/global-components/chat/chat.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },

  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'dashboard-config.json' },
  },
  {
    path: 'opportunity-simulator',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'opportunity-simulator-config.json' },
  },
  {
    path: 'opportunity-overview',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'opportunity-overview-config.json' },
  },
  {
    path: 'europe-impact-report',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'europe-Impact-report.json' },
  },
  {
    path: 'sales-overview',
    component: BarChartComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'customer-overview',
    component: DashboardComponent,
    data: { configFile: 'customer-overview.json' },
    canActivate: [AuthGuard],
  },
  {
    path: 'cspec-bridge',
    component: DashboardComponent,
    data: { configFile: 'cspec-bridge.json' },
    canActivate: [AuthGuard],
  },
  {
    path: 'cspec-sales-bridge',
    component: DashboardComponent,
    data: { configFile: 'cspec-sales-bridge.json' },
    canActivate: [AuthGuard],
  },
  {
    path: 'financial-metrics',
    component: DashboardComponent,
    data: { configFile: 'financial-metrics-poc.json' },
    canActivate: [AuthGuard],
  },
   {
    path: 'detailed_view',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'psbu_sales_overview.json' },
  },
  {
    path: 'chat',
    component: ChatComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'chat-config/chat-config.json' },
  },
  {
    path: '**',
    redirectTo: 'opportunity-overview',
  },
];
