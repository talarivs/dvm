import {
  Component,
  OnInit,
  QueryList,
  ViewChild,
  ViewChildren,
  ViewContainerRef,
} from '@angular/core';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { WidgetRendererComponent } from '../widget-renderer/widget-renderer.component';
import { ChartRendererService } from '../../../../my-shared-lib/src/lib/shared-services/chart-renderer.service';
import { ActivatedRoute } from '@angular/router';
import { ConfigService } from '../../../../my-shared-lib/src/lib/shared-services/config.service';
import { GlobalFilterComponent } from '../../../../my-shared-lib/src/lib/global-components/global-filter/global-filter.component';
import { Subscription } from 'rxjs';
import { GlobalFilterService } from '../../../../my-shared-lib/src/lib/shared-services/global-filter-service';
import { GlobalService } from '../../../../my-shared-lib/src/lib/shared-services/global.service';
import { CustomFilterComponent } from '../../../../my-shared-lib/src/lib/global-components/custom-filter/custom-filter.component';
import { ButtonComponent } from '../../../../my-shared-lib/src/lib/global-components/button/button.component';
import { LegendTableComponent } from '../../../../my-shared-lib/src/lib/global-components/legend-table/legend-table.component';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-dashboard',
  imports: [
    HttpClientModule,
    WidgetRendererComponent,
    CommonModule,
    GlobalFilterComponent,
    CustomFilterComponent,
    ButtonComponent,
    LegendTableComponent,
    MatIconModule,
  ],
  standalone: true,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  configurations: any = {};
  dashboardType: any;
  @ViewChildren('chartContainer', { read: ViewContainerRef })
  chartContainers!: QueryList<ViewContainerRef>;
  private subscriptions = new Subscription();

  globalDropdownConfig: any;
  selectedYear: number = 2024;
  configFileName!: string;
  clickedWidgetId: string | null = null;

  constructor(
    public configService: ConfigService,
    private route: ActivatedRoute,
    private globalFilterService: GlobalFilterService,
    private service: GlobalService
  ) {}

  ngOnInit() {
    this.configService.bubbleClick$.subscribe((widgetId) => {
      this.clickedWidgetId = widgetId;
    });
    const data = this.route.snapshot.data;
    if (data['configFile']) {
      this.configFileName = data['configFile'];
    }
    this.globalFilterService.updateAllFilters({
      queryParams: {},
      requestParams: {},
      widgetId: null,
    });
    this.loadCharts();
  }

  loadCharts() {
    const configSub = this.configService
      .getDashboardConfig(this.configFileName)
      .subscribe((response) => {
        if(response.clearGlobalFilters)
        {
        this.service.resetFilterSelection(true,true);
        }
        else
        {
        this.service.resetFilterSelection(true);
        }
        this.configurations = response;
      });
    this.subscriptions.add(configSub);
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
    this.globalFilterService.clearAllFilters();
    this.globalFilterService.activeFilter = null;
  }
  resetSelection() {
    this.service.resetNotify();
  }
}
