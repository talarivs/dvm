/**
 * Custom Components Override Index
 *
 * All custom overrides are exported from this single file.
 * Import from '@custom' to use these components/services.
 *
 * Custom Overrides:
 * - BarChartComponent: Pink/red color (#e91e2fff)
 * - PieChartComponent: 70% radius
 * - ChartRendererService: Uses custom components
 */

// Custom Chart Components
export { BarChartComponent } from './chart-components/bar-chart/bar-chart.component';
export { PieChartComponent } from './chart-components/pie-chart/pie-chart.component';

// Custom Services
export { ChartRendererService } from './shared-services/chart-renderer.service';
