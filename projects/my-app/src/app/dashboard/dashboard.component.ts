import { AfterViewInit, Component, OnInit, QueryList, ViewChild, ViewChildren, ViewContainerRef } from '@angular/core';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { NumberStatsComponent } from "../number-stats/number-stats.component";
import { NgClass } from '@angular/common';
import { WidgetRendererComponent } from '../widget-renderer/widget-renderer.component';
import { ChartRendererService } from '../../../../my-shared-lib/src/lib/shared-services/chart-renderer.service';
import { ChartService } from '../../../../my-shared-lib/src/lib/shared-services/chart.service';
import { forkJoin, map } from 'rxjs';
import { GlobalDropdownComponent } from '../../../../my-shared-lib/src/lib/chart-components/global-dropdown/global-dropdown.component';
import { GlobalSelectionComponent } from '../../../../my-shared-lib/src/lib/chart-components/global-selection/global-selection.component';

@Component({
  selector: 'app-dashboard',
  imports: [HttpClientModule, WidgetRendererComponent, ],
  standalone: true,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  charts: any[] = [];
  dashboardType: any;
  @ViewChildren('chartContainer', { read: ViewContainerRef })
  chartContainers!: QueryList<ViewContainerRef>;

  globalDropdownConfig: any;
  selectedYear: number = 2024;

  constructor(
    private chartRendererService: ChartRendererService,
    private http: HttpClient,
    public _chartService: ChartService,
  ) { }

  ngOnInit() {
    this.loadCharts();
  }

  onYearChange(year: number) {
    this.selectedYear = year;
  }

  loadCharts() {
    this._chartService.getChart().subscribe((response) => {
      const statObservables: any[] = [];

      response.forEach((res: any) => {
        res.stats.forEach((stat: any) => {
          statObservables.push(
            this._chartService.getChartConfig(stat.apiUrl).pipe(
              map((statData) => ({ stat, statData }))
            )
          );
        });
      });

      forkJoin(statObservables).subscribe((results) => {
        results.forEach(({ stat, statData }) => {
          delete stat.apiUrl;
          Object.assign(stat, statData);
        });

        this.charts = response;
      });
    });
  }

}


// ngOnInit() {
//   // Fetch charts from API
//   this._chartService.getChart().subscribe((response) => {
//     const statObservables: any[] = [];

//     if (response) {
//       response.forEach((res: any) => {
//         res.stats.forEach((stat: any) => {

//           statObservables.push(
//             this._chartService.getStatData(stat.apiUrl).pipe(

//               map((statData) => ({ stat, statData }))
//             )
//           );
//         });
//       });
//     }

//     forkJoin(statObservables).subscribe((results) => {

//       results.forEach(({ stat, statData }) => {
//         delete stat.apiUrl;
//         Object.assign(stat, statData);
//       });


//       console.log(response);
//       this.charts = response;
//       this.dashboardType = 'Client Dashboard';
//     });
//   });
// }
