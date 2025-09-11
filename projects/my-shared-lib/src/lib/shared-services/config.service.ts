import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../../my-app/src/environments/environment';


@Injectable({
  providedIn: 'root',
})
export class ConfigService {

  private router = inject(Router);
  apiUrl = environment.apiUrl;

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
      .map(([key, value]) => {
        const rawValues = Array.isArray(value) ? value.flat(Infinity) : [value]; // recursively flatten the array to any depth eg. [[[]]].
        const updatedValues = rawValues.filter(v =>
          v !== null &&
          v !== undefined &&
          v !== '' &&
          !(Array.isArray(v) && v.length === 0)
        );

        if (updatedValues?.length === 0) return null;

        return {
          attributeName: key,
          operator: updatedValues.length > 1 ? 'IN' : '=',
          attributeValues: updatedValues,
          logicalOperator: 'AND'
        };
      })
      .filter((filter): filter is NonNullable<typeof filter> => filter !== null); //emoves null entries from the array.

    // Adjust logicalOperator handling
    if (dynamicFilters.length > 0) {
      dynamicFilters[dynamicFilters.length - 1].logicalOperator = '';
      if (staticFilters.length > 0) {
        staticFilters[staticFilters.length - 1].logicalOperator = 'AND';
      }
    } else {
      if (staticFilters.length > 0) {
        staticFilters[staticFilters.length - 1].logicalOperator = '';
      }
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

  getApi(url: string, filters?: any, functionName?: any, attributeNames: any = [], costFilter: any = null, method = 'post'): Observable<any> {
    const useQueryParams = filters?.useQueryParams === true;
    let payload: any;
    if (costFilter != null) {
      payload = {
        "functionName": functionName,
        "version": "1.0",
        "requestData": {
          costFilter: costFilter,
          "filter": this.createPayload(filters, attributeNames, functionName)
        }
      }
    }
    else {
      payload = {
        "functionName": functionName,
        "version": "1.0",
        "requestData": {
          "filter": this.createPayload(filters, attributeNames, functionName)
        }
      }
    }
    const queryParams = useQueryParams
      ? this.buildQueryParams(filters?.queryParams || {})
      : new HttpParams();



    return method === 'post'
      ? this.http.post<any>(url, payload, { params: queryParams })
      : this.http.get(url, { params: queryParams });
  }


  // createPayload(filters: { [key: string]: string[] }, attributeNames = [], functionName: string) {
  //   if (functionName == 'ProductMetrics') {
  //   filters['market_segment'] = [''];
  // }
  // else{
  //   filters['masterfilter'] = ['Include'];
  // }
  //   const keys = Object.keys(filters);

  //   const where = keys
  //     .map((key, index) => {
  //       let values = filters[key];
  //       // Skip if empty or contains only 'All'
  //       if (!values || values.length === 0 || values.includes("All")) {
  //         return null;
  //       }

  //       // Special handling for cleaned_vertical
  //       if (key === "cleaned_vertical") {
  //         values = values.map(v =>
  //           v.toLowerCase() === "o&g"
  //             ? "OIL & GAS"
  //             : v.toUpperCase()
  //         );
  //       }

  //       return {
  //         attributeName: key,
  //         operator: "IN",
  //         attributeValue: values,
  //         logicalOperator: ""
  //       };
  //     })
  //     .filter(Boolean) // remove nulls
  //     .map((condition, index, arr) => ({
  //       ...condition!,
  //       logicalOperator: index === arr.length - 1 ? "" : "AND"
  //     }));

  //   return {
  //     attributeNames: attributeNames,
  //     where,
  //     join: {},
  //     orderBy: {}
  //   };
  // }

  createPayload(filters: { [key: string]: string[] }, attributeNames: string[] = [], functionName: string) {
  if (functionName === 'ProductMetrics') {
    return {
      entity: 'product_header',
      attributeNames: attributeNames, // coming from config
      filterName: '',
      where: [
        {
          attributeName: 'market_segment',
          operator: '=',
          attributeValue: filters['market_segment'] ?? [],
          scope: ''
        }
      ],
      join: {},
      orderBy: {}
    };
  }


  // Generic case for other dashboards
  filters['masterfilter'] = ['Include'];

  const keys = Object.keys(filters);

  const where = keys
    .map((key) => {
      let values = filters[key];
      if (!values || values.length === 0 || values.includes('All')) {
        return null;
      }

      if (key === 'cleaned_vertical') {
        values = values.map(v =>
          v.toLowerCase() === 'o&g' ? 'OIL & GAS' : v.toUpperCase()
        );
      }

      return {
        attributeName: key,
        operator: 'IN',
        attributeValue: values,
        logicalOperator: ''
      };
    })
    .filter(Boolean)
    .map((condition, index, arr) => ({
      ...condition!,
      logicalOperator: index === arr.length - 1 ? '' : 'AND'
    }));

  return {
    attributeNames: attributeNames,
    where,
    join: {},
    orderBy: {}
  };
}



 getHeadernAttribute(url: string) {
    return this.http.get(url);
  }

  saveData(payload: any, source: string, url: string) {
    const finalPayload = {
      "stateVariable": {
        "workflowId": 252,
        "transactionStateStore": {}
      },
      "requestData": {
        "source": source,
        "phe_ecosystem": payload
      },
      "responseData": {},
      "entity": "phe",
      "batchId": "3e2b4f5d-8a1b-49e5-935a-76d9f9cfa2d4",
      "workflowId": "a6721d71-18fb-4b88-b97b-2337c5438799",
      "endpoints": {
        "phe": [
          {
            "version": "1.0",
            "functionName": "PheInsertUpdateService"
          }
        ]
      },
      "communicationType": "rest",
      "version": "1.0"
    }
    return this.http.post(url, finalPayload);
  }

      upload(file: File,url:string): Observable<any> {
        return this.http.post(
          url,
          file, // send the File (Blob) directly as the body
          {
            headers: new HttpHeaders({ 'Content-Type': 'application/octet-stream' }),
            withCredentials: true, // keep if you rely on cookies; otherwise remove
            responseType: 'json',
          }
        );
      }


  getConfig(url: string, filters?: any, method = 'post', isTable = false): Observable<any> {
    const useQueryParams = filters?.useQueryParams === true;

    if (filters && 'useQueryParams' in filters) {
      delete filters.useQueryParams;
    }

    const payload = this.buildPayload(filters?.requestParams || {});
    const queryParams = useQueryParams
      ? this.buildQueryParams(filters?.queryParams || {})
      : new HttpParams();

    if (!!isTable) {
      payload.filter.where = payload.filter.where.filter((elm: any) => elm.attributeName === 'customer_spec');
    }

    return method === 'post'
      ? this.http.post<any>(url, payload, { params: queryParams })
      : this.http.get(url, { params: queryParams });
  }



  getDropdownOptions(url: string, payload: any): Observable<any> {
    return this.http.post(url, payload);
  }

  getData(url: string) {
    return this.http.get(url)
  }
}
