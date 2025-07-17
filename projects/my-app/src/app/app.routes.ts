import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { BarChartComponent } from '../../../my-shared-lib/src/lib/chart-components/bar-chart/bar-chart.component';
import { LineChartComponent } from '../../../my-shared-lib/src/lib/chart-components/line-chart/line-chart.component';
import { QuadBubbleChartComponent } from '../../../my-shared-lib/src/lib/chart-components/quad-bubble-chart/quad-bubble-chart.component';

export const routes: Routes = [
  {
    path: '', component: DashboardComponent,
    data: { configFile: 'dashboard-config.json' }
  },

  {
    path: 'dashboard',
    component: DashboardComponent,
    data: { configFile: 'dashboard-config.json' }
  },
  {
    path: 'opportunity-simulator',
    component: DashboardComponent,
    data: { configFile: 'opportunity-simulator-config.json' }
  },
  {
    path: 'opportunity-overview',
    component: DashboardComponent,
    data: { configFile: 'opportunity-overview-config.json' }
  },
  {
    path: 'dashboard1',
    component: DashboardComponent,
    data: { configFile: 'dashboard-one-config.json' }
  },
  { path: 'sales-overview', component: BarChartComponent },
  { path: 'revenue-growth', component: LineChartComponent },
  { path: 'product-health', component: QuadBubbleChartComponent },
  {
    path: 'customer-overview',
    component: DashboardComponent,
    data: { configFile: 'customer-overview.json' }
  },
    {
    path: 'cspec-bridge',
    component: DashboardComponent,
    data: { configFile: 'cspec-bridge.json' }
  },
];
