import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, forkJoin, Observable, of } from 'rxjs';
import { QuadBubbleChartComponent } from '../chart-components/quad-bubble-chart/quad-bubble-chart.component';
import { environment } from '../../../../my-app/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ConfigService {
  private BASE_URL = environment.BASE_URL;

  constructor(private http: HttpClient) {}

  getDashboardConfig(configFileName: string): Observable<any> {
    return this.http.get(`/assets/dashboard-config/${configFileName}`);
  }

  getConfig(url: string, params?: any): Observable<any> {
    let httpParams = new HttpParams();

    if (params) {
      for (const key in params) {
        if (Array.isArray(params[key])) {
          httpParams = httpParams.append(key, params[key].join(','));
        } else {
          httpParams = httpParams.set(key, params[key]);
        }
      }
    }

    return this.http.get<any>(url, { params: httpParams });
  }

  getDropdownOptions(url: string, payload: any): Observable<any> {
    return this.http.post(url, payload);
  }
}
