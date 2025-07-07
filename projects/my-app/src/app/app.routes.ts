import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { BarChartComponent } from '../../../my-shared-lib/src/lib/chart-components/bar-chart/bar-chart.component';
import { LineChartComponent } from '../../../my-shared-lib/src/lib/chart-components/line-chart/line-chart.component';
import { QuadBubbleChartComponent } from '../../../my-shared-lib/src/lib/chart-components/quad-bubble-chart/quad-bubble-chart.component';

export const routes: Routes = [
  { path: '', component:DashboardComponent },
  { path: 'sales-overview', component: BarChartComponent },
  { path: 'revenue-growth', component: LineChartComponent },
  { path: 'product-health', component: QuadBubbleChartComponent }
];
