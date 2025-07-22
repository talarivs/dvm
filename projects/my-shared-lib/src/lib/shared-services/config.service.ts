import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, forkJoin, Observable, of } from 'rxjs';
import { QuadBubbleChartComponent } from '../chart-components/quad-bubble-chart/quad-bubble-chart.component';

@Injectable({
  providedIn: 'root',
})
export class ConfigService {

  constructor(private http: HttpClient) { }

  getDashboardConfig(configFileName: string): Observable<any> {
    return this.http.get(`/assets/dashboard-config/${configFileName}`);
  }

  // getConfig(url: string, filters?: any): Observable<any> {
  //   const useQueryParams = filters?.useQueryParams === true;

  //   // Remove useQueryParams from filters to avoid polluting requestParams
  //   if (filters && 'useQueryParams' in filters) {
  //     delete filters.useQueryParams;
  //   }

  //   const queryParamFilters = filters?.queryParams || {};
  //   console.log('Filters:', filters);
  //   console.log('Query Params:', queryParamFilters);
  //   const requestParamFilters = filters?.requestParams || {};
  //   console.log('Request Params:', requestParamFilters);

  //   // Initialize payload with static filters
  //   const whereConditions = [
  //     {
  //       attributeName: 'customer_name',
  //       operator: '!=',
  //       attributeValues: ['NA'],
  //       logicalOperator: 'AND',
  //     },
  //     {
  //       attributeName: 'latest_shop_order_flag',
  //       operator: '=',
  //       attributeValues: [0],
  //       logicalOperator: 'AND',
  //     }
  //   ];

  //   // Add dynamic filters from form values
  //   const dynamicFilters = Object.entries(requestParamFilters)
  //     .filter(([_, value]) => value !== null && value !== undefined && value !== '')
  //     .map(([key, value]) => ({
  //       attributeName: key,
  //       operator: '=',
  //       attributeValues: Array.isArray(value) ? value : [value],
  //       logicalOperator: 'AND'
  //     }));

  //   if (dynamicFilters.length > 0) {
  //     dynamicFilters[dynamicFilters.length - 1].logicalOperator = '';

  //     whereConditions[whereConditions.length - 1].logicalOperator = 'AND';
  //   } else {

  //     whereConditions[whereConditions.length - 1].logicalOperator = '';
  //   }

  //   const payload = {
  //     filter: {
  //       where: [...whereConditions, ...dynamicFilters],
  //       join: {},
  //       orderBy: {}
  //     }
  //   };

  //   // Construct query params if needed
  //   let queryParams = new HttpParams();
  //   if (useQueryParams) {
  //     for (const key in queryParamFilters) {
  //       const value = queryParamFilters[key];

  //       if (key === 'slider_range' && Array.isArray(value) && value.length === 2) {
  //         const start = parseInt(value[0], 10) + 1;
  //         const end = parseInt(value[1], 10);

  //         queryParams = queryParams.set('startRange', start.toString());
  //         queryParams = queryParams.set('endRange', end.toString());
  //       } else {
  //         queryParams = queryParams.set(key, Array.isArray(value) ? value.join(',') : value);
  //       }
  //     }
  //   }

  //   return this.http.post<any>(url, payload, {
  //     params: queryParams
  //   });
  // }

  // private buildPayload(requestParamFilters: any): any {
  //   const staticFilters = [
  //     {
  //       attributeName: 'customer_name',
  //       operator: '!=',
  //       attributeValues: ['NA'],
  //       logicalOperator: 'AND',
  //     },
  //     {
  //       attributeName: 'latest_shop_order_flag',
  //       operator: '=',
  //       attributeValues: [true],
  //       logicalOperator: 'AND',
  //     }
  //   ];

  //   const dynamicFilters = Object.entries(requestParamFilters)
  //     .filter(([_, value]) => (value !== null && value !== undefined && value !== '0') || (Array.isArray(value) && value?.length > 0))
  //     .map(([key, value]) => ({
  //       attributeName: key,
  //       operator: '=',
  //       attributeValues: Array.isArray(value) ? value : [value],
  //       logicalOperator: 'AND'
  //     }));

  //   if (dynamicFilters.length > 0) {
  //     dynamicFilters[dynamicFilters.length - 1].logicalOperator = '';
  //     staticFilters[staticFilters.length - 1].logicalOperator = 'AND';
  //   } else {
  //     staticFilters[staticFilters.length - 1].logicalOperator = '';
  //   }

  //   return {
  //     filter: {
  //       where: [...staticFilters, ...dynamicFilters],
  //       join: {},
  //       orderBy: {}
  //     }
  //   };
  // }

  private buildPayload(requestParamFilters: any): any {
    const staticFilters = [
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
      }
    ];

    const dynamicFilters = Object.entries(requestParamFilters)
      .filter(([_, value]) => {
      // Filter out empty, null, or ["All"]
      if (Array.isArray(value)) {
        const filteredValue = value.filter(v => v?.toLowerCase?.() !== 'all' && v !== 'Select All');
        return filteredValue.length > 0;
      }
      return value !== null && value !== undefined && value !== '0';
    })
    .map(([key, value]) => {
      const updatedValues = Array.isArray(value) ? value.filter(v => v !== 'all' && v !== 'Select All') : [value];

      return {
        attributeName: key,
        operator: updatedValues.length > 1 ? 'IN' : '=', 
        attributeValues: updatedValues,
        logicalOperator: 'AND'
      }; });

    if (dynamicFilters.length > 0) {
      dynamicFilters[dynamicFilters.length - 1].logicalOperator = '';
      staticFilters[staticFilters.length - 1].logicalOperator = 'AND';
    } else {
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
      else if(key === 'button')
      {
        params = params.set(value[0], true);
      }
      else {
        params = params.set(key, Array.isArray(value) ? value.join(',') : value);
      }
    }

    return params;
  }


  getConfig(url: string, filters?: any, method = 'post'): Observable<any> {
    const useQueryParams = filters?.useQueryParams === true;
    if (filters && 'useQueryParams' in filters) {
      delete filters.useQueryParams;
    }

    const payload = this.buildPayload(filters?.requestParams || {});
    const queryParams = useQueryParams ? this.buildQueryParams(filters?.queryParams || {}) : new HttpParams();

    return method === 'post' ? this.http.post<any>(url, payload, { params: queryParams }) : this.http.get(url, { params: queryParams});
  }


  getDropdownOptions(url: string, payload: any): Observable<any> {
    return this.http.post(url, payload);
  }
}
