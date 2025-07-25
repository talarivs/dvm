import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, forkJoin, Observable, of } from 'rxjs';
import { QuadBubbleChartComponent } from '../chart-components/quad-bubble-chart/quad-bubble-chart.component';
import { Router } from '@angular/router';


@Injectable({
  providedIn: 'root',
})
export class ConfigService {

  private router = inject(Router);

  constructor(private http: HttpClient) { }

  getDashboardConfig(configFileName: string): Observable<any> {
    return this.http.get(`/assets/dashboard-config/${configFileName}`);
  }

  private buildPayload(requestParamFilters: any): any {
    const currentPath = this.router.url.split('?')[0]; // Remove query params
    const dashboardName = currentPath.startsWith('/') ? currentPath.substring(1) : currentPath;

    let staticFilters: any[] = [];

    if (dashboardName === 'customer-overview') {
      staticFilters = [
        {
          attributeName: 'customer_name',
          operator: '!=',
          attributeValues: ['NA'],
          logicalOperator: 'AND',
        },
      ];
    } else if (dashboardName !== 'opportunity-overview') {
      staticFilters = [
        {
          attributeName: 'customer_name',
          operator: '!=',
          attributeValues: ['NA'],
          logicalOperator: 'AND',
        },
        {
          attributeName: 'latest_shop_order_flag',
          operator: '=',
          attributeValues: [true],
          logicalOperator: 'AND',
        },
      ];
    }

    const dynamicFilters = Object.entries(requestParamFilters)
      .filter(([_, value]) => {
        if (Array.isArray(value)) {
          const filteredValue = value.filter(v => v !== null);
          return filteredValue.length > 0;
        }
        return value !== null && value !== undefined && value !== '0';
      })
      .map(([key, value]) => {
        const updatedValues = Array.isArray(value) ? value.filter(v => v !== null) : [value];

        return {
          attributeName: key,
          operator: updatedValues.length > 1 ? 'IN' : '=',
          attributeValues: updatedValues,
          logicalOperator: 'AND'
        };
      });

    // Adjust logicalOperator handling
    if (dynamicFilters.length > 0) {
      dynamicFilters[dynamicFilters.length - 1].logicalOperator = '';
      if (staticFilters.length > 0)
        staticFilters[staticFilters.length - 1].logicalOperator = 'AND';
    } else {
      if (staticFilters.length > 0)
        staticFilters[staticFilters.length - 1].logicalOperator = '';
    }

    return {
      filter: {
        where: [...staticFilters, ...dynamicFilters],
        join: {},
        orderBy: {}
      }
    };
  }




  private buildQueryParams(queryParamFilters: any): HttpParams {
    let params = new HttpParams();
    for (const key in queryParamFilters) {
      const value = queryParamFilters[key];

      if (key === 'slider_range' && Array.isArray(value) && value.length === 2) {
        const start = parseInt(value[0], 10);
        const end = parseInt(value[1], 10);

        params = params.set('startRange', start.toString());
        console.log('Start Range:', start);
        params = params.set('endRange', end.toString());
      }
      else if (key === 'button') {
        params = params.set(value[0], true);
      }
      else {
        params = params.set(key, Array.isArray(value) ? value.join(',') : value);
      }
    }

    return params;
  }


  // getConfig(url: string, filters?: any, method = 'post'): Observable<any> {
  //   const useQueryParams = filters?.useQueryParams === true;
  //   if (filters && 'useQueryParams' in filters) {
  //     delete filters.useQueryParams;
  //   }
  //   const payload = this.buildPayload(filters?.requestParams || {});
  //   const queryParams = useQueryParams ? this.buildQueryParams(filters?.queryParams || {}) : new HttpParams();

  //   return method === 'post' ? this.http.post<any>(url, payload, { params: queryParams }) : this.http.get(url, { params: queryParams });
  // }
  getConfig(url: string, filters?: any, method = 'post'): Observable<any> {
  const useQueryParams = filters?.useQueryParams === true;

  if (filters && 'useQueryParams' in filters) {
    delete filters.useQueryParams;
  }

  const payload = this.buildPayload(filters?.requestParams || {});
  const queryParams = useQueryParams
    ? this.buildQueryParams(filters?.queryParams || {})
    : new HttpParams();

  return method === 'post'
    ? this.http.post<any>(url, payload, { params: queryParams })
    : this.http.get(url, { params: queryParams });
}



  getDropdownOptions(url: string, payload: any): Observable<any> {
    return this.http.post(url, payload);
  }
}
