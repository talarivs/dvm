import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { BehaviorSubject, forkJoin, Observable, of } from "rxjs";
import { QuadBubbleChartComponent } from "../chart-components/quad-bubble-chart/quad-bubble-chart.component";

@Injectable({
  providedIn: 'root'
})
export class ChartConfigService {

  private selectionTypeSubject = new BehaviorSubject<'year' | 'region'>('year');
  private selectionValueSubject = new BehaviorSubject<string | number>(2023);

  selectionType$ = this.selectionTypeSubject.asObservable();
  selectionValue$ = this.selectionValueSubject.asObservable();



  constructor(
    private http: HttpClient
  ) { }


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

  getChart(configFileName: string): Observable<any> {
    return this.http.get(`/assets/dashboard-config/${configFileName}`);
  }


  getChartConfig(url: string): Observable<any> {
    return this.http.get<any>(url);
  }

}
