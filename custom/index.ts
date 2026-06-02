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

import { BarChartComponent } from './chart-components/bar-chart/bar-chart.component';

// Custom Chart Components
// export { BarChartComponent } from './chart-components/bar-chart/bar-chart.component';
// export { PieChartComponent } from './chart-components/pie-chart/pie-chart.component';
// export { StackBarChartComponent } from './chart-components/stack-bar-chart/stack-bar-chart.component';
// export { BubbleChartComponent } from './chart-components/bubble-chart/bubble-chart.component';

// Custom Services
export { ChartRendererService } from './shared-services/chart-renderer.service';
export { CustomGlobalFilterService } from './shared-services/global-filter.service';
export { CustomChartFilterHandlerService } from './shared-services/chart-filter-handler.service';
export { CustomConfigService } from './shared-services/custom-config.service';
// export { InputBoxComponent } from './global-components/input-box/input-box.component';
export { StackBarChartComponent } from './chart-components/stack-bar-chart/stack-bar-chart.component';
export { BarChartComponent } from './chart-components/bar-chart/bar-chart.component';
export { ImageShow } from './global-components/image-show/image-show';
export {HorizontalBarChartComponent} from './chart-components/horizontal-bar-chart/horizontal-bar-chart.component';
export { ConfigDrivenSuperTableComponent } from './chart-components/config-driven-super-table/config-driven-super-table.component';
export { PatHaulTruckScreenComponent } from './chart-components/pat-haul-truck-screen/pat-haul-truck-screen.component';
