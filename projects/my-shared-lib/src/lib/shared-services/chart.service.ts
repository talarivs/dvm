import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { BehaviorSubject, forkJoin, Observable, of } from "rxjs";
import { QuadBubbleChartComponent } from "../chart-components/quad-bubble-chart/quad-bubble-chart.component";

@Injectable({
  providedIn: 'root'
})
export class ChartService {

  private selectionTypeSubject = new BehaviorSubject<'year' | 'region'>('year');
  private selectionValueSubject = new BehaviorSubject<string | number>(2023);

  selectionType$ = this.selectionTypeSubject.asObservable();
  selectionValue$ = this.selectionValueSubject.asObservable();
  loader: any;



  constructor(
    private http: HttpClient) { }
  setSelection(type: 'year' | 'region', value: string | number) {
    this.selectionTypeSubject.next(type);
    this.selectionValueSubject.next(value);
  }

  getSelectionConfig(): Observable<any> {
    return this.http.get('/assets/chart-mock-data/selection-type-config.json');
  }
  getSelectedValue(): string | number {
    return this.selectionValueSubject.getValue();
  }
  getSelected(): { type: 'year' | 'region'; value: string | number } {
    return {
      type: this.selectionTypeSubject.getValue(),
      value: this.selectionValueSubject.getValue()
    };
  }


  getSelectionType(): 'year' | 'region' {
    return this.selectionTypeSubject.getValue();
  }
  // private selectedYearSubject = new BehaviorSubject<number>(2023);
  // selection$ = this.selectedYearSubject.asObservable();

  // constructor(
  //   private http: HttpClient) { }


  // setSelectedYear(year: number) {
  //   this.selectedYearSubject.next(year);
  // }

  // getSelectedYear(): number {
  //   return this.selectedYearSubject.getValue();
  // }


  getChart(): Observable<any> {
    return this.http.get<any>('/assets/dashboard-config/dashboard-config.json');
  }

  getChartConfig(url: string): Observable<any> {
    return this.http.get<any>(url);
  }

  getGlobalDropdown(): Observable<any> {
    return this.http.get('/assets/chart-mock-data/dropdown-data.json');
  }


  getWidgetData(widgetId: any) {
    let widgetConfig;

    switch (widgetId) {
      case 'salesByEngine':
        widgetConfig = {
          chart: {
            type: 'bar',
            stacked: true,
            title: 'Sales by Engine & Certification',
            xAxis: {
              title: 'Engine Types',
              categories: [
                'B6.7',
                'L9',
                'X12',
                'F3.8',
                'B4.5',
                'X15',
                'F2.8',
                'other',
                'G12',
              ],
            },
            yAxis: {
              title: 'Sales (in millions)',
              labels: {
                format: '{value}M',
              },
            },
            series: [
              {
                name: 'TIER 4 FINAL',
                data: [20, 30, 15, 10, 5, 10, 5, 2, 1],
                color: '#a6d96a',
              },
              {
                name: 'TIER 3',
                data: [15, 25, 10, 5, 3, 5, 2, 1, 0],
                color: '#fdae61',
              },
              {
                name: 'STAGE V',
                data: [10, 20, 8, 4, 2, 3, 1, 0.5, 0],
                color: '#fee08b',
              },
              {
                name: 'OTHER',
                data: [5, 10, 5, 2, 1, 1, 0.5, 0.2, 0],
                color: '#d73027',
              },
              {
                name: 'EPA21',
                data: [12, 18, 9, 4, 2, 2, 1, 0.5, 0],
                color: '#4575b4',
              },
              {
                name: 'EPA21 CANADA',
                data: [7, 14, 6, 3, 1, 1, 0.5, 0.2, 0],
                color: '#91bfdb',
              },
              {
                name: 'EPA17',
                data: [10, 8, 4, 2, 1, 1, 0.5, 0.1, 0],
                color: '#f46d43',
              },
            ],
            legend: {
              enabled: true,
              position: 'top',
            },
          },
        };
        break;
      case 'widget84':
        widgetConfig = {
          chart: [
            [
              [28604, 77, 17096869, 'Australia'],
              [41163, 77.4, 27662440, 'Canada'],
              [3516, 68, 1154605773, 'China'],
              [13670, 74.7, 10582082, 'Cuba'],
              [28599, 75, 4986705, 'Finland']
            ],
            [
              [44056, 81.8, 23968973, 'Australia'],
              [43294, 81.7, 35939927, 'Canada'],
              [13334, 76.9, 1376048943, 'China'],
              [21291, 78.5, 11389562, 'Cuba'],
              [38923, 80.8, 5503457, 'Finland']
            ]
          ]
        };
        break;

     
      // Add other widget configurations here as needed
      default:
        widgetConfig = null; // Handle invalid widgetId if necessary
        break;
    }

    return of(widgetConfig);
  }
}
