import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { BehaviorSubject, forkJoin, Observable, of } from "rxjs";
import { QuadBubbleChartComponent } from "../chart-components/quad-bubble-chart/quad-bubble-chart.component";

@Injectable({
  providedIn: 'root'
})
export class ConfigService {

  constructor(
    private http: HttpClient
  ) { }

  getDashboardConfig(configFileName: string): Observable<any> {
    return this.http.get(`/assets/dashboard-config/${configFileName}`);
  }


  getConfig(url: string): Observable<any> {
    return this.http.get<any>(url);
  }

}
