import { AfterViewInit, Component, OnInit, QueryList, ViewChild, ViewChildren, ViewContainerRef } from '@angular/core';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { NumberStatsComponent } from "../number-stats/number-stats.component";
import { CommonModule, NgClass } from '@angular/common';
import { WidgetRendererComponent } from '../widget-renderer/widget-renderer.component';
import { ChartRendererService } from '../../../../my-shared-lib/src/lib/shared-services/chart-renderer.service';
import { ChartService } from '../../../../my-shared-lib/src/lib/shared-services/chart.service';
import { forkJoin, map } from 'rxjs';
import { GlobalSelectionComponent } from '../../../../my-shared-lib/src/lib/chart-components/global-selection/global-selection.component';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  imports: [HttpClientModule, WidgetRendererComponent, GlobalSelectionComponent, CommonModule ],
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
    private chartRendererService: ChartRendererService,
    private http: HttpClient,
    public _chartService: ChartService,
     private route: ActivatedRoute
  ) { }

  ngOnInit() {

    const data = this.route.snapshot.data;
    if (data['configFile']) {
      this.configFileName = data['configFile'];
    }

    this.loadCharts();
  }

  onYearChange(year: number) {
    this.selectedYear = year;
  }

  loadCharts() {
    this._chartService.getChart(this.configFileName).subscribe((response) => this.configurations = response);
  }

}