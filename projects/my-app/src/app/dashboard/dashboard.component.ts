import { Component, OnInit, QueryList, ViewChild, ViewChildren, ViewContainerRef } from '@angular/core';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { WidgetRendererComponent } from '../widget-renderer/widget-renderer.component';
import { ChartRendererService } from '../../../../my-shared-lib/src/lib/shared-services/chart-renderer.service';
import { ActivatedRoute } from '@angular/router';
import { ConfigService } from '../../../../my-shared-lib/src/lib/shared-services/config.service';
import { GlobalFilterComponent } from '../../../../my-shared-lib/src/lib/global-components/global-filter/global-filter.component';

@Component({
  selector: 'app-dashboard',
  imports: [HttpClientModule, WidgetRendererComponent, CommonModule, GlobalFilterComponent ],
  standalone: true,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  configurations: any[] = [];
  dashboardType: any;
  @ViewChildren('chartContainer', { read: ViewContainerRef })
  chartContainers!: QueryList<ViewContainerRef>;

  globalDropdownConfig: any;
  selectedYear: number = 2024;
  configFileName!: string;

  constructor(
    public configService: ConfigService,
     private route: ActivatedRoute
  ) { }

  ngOnInit() {

    const data = this.route.snapshot.data;
    if (data['configFile']) {
      this.configFileName = data['configFile'];
    }

    this.loadCharts();
  }

  loadCharts() {
    this.configService.getDashboardConfig(this.configFileName).subscribe((response) => this.configurations = response);
  }

}