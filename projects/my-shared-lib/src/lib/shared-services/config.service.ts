import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, filter, Observable, of } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../../my-app/src/environments/environment';
import { users } from '../../../../my-app/public/assets/role-map/role-map';
import { RoleMenu } from '../../../../my-app/public/assets/role-map/user-role';
import { Menu } from '../../../../my-app/public/assets/role-map/menu';

type SfeMeta = {
  quarter_year: string;
  product_category?: string;
  product_platform?: string;
  productPortfolio?: string;
  product_id?: string;
};
@Injectable({
  providedIn: 'root',
})
export class ConfigService {
  private router = inject(Router);
  private sfeMetaCache: Partial<SfeMeta> = {};
  apiUrl = environment.apiUrl;
  platformUrl = environment.platformUrl;

  constructor(private http: HttpClient) { }

  getDashboardConfig(configFileName: string): Observable<any> {
    return this.http.get(`/assets/dashboard-config/${configFileName}`);
  }

  getRole(email: string): Observable<string> {
    const user = users.find(
      (u) => u.Email.toLowerCase() === email.toLowerCase()
    );
    return of(user ? user.Role : '');
  }

  getMenu(role: string): Observable<string[]> {
    return of(RoleMenu[role] || []);
  }

  getMenuItems(): Observable<string[]> {
    return Menu;
  }
  getQuadrant() {
    return this.http.get(`${this.apiUrl}/api/v1/phm/current-year`);
  }

  private drilldownDataSource = new BehaviorSubject<any>(null);
  drilldownData$ = this.drilldownDataSource.asObservable();

  private drilldownTitle = new BehaviorSubject<any>(null);
  drilldownTiltle$ = this.drilldownTitle.asObservable();

  private simulatedDataSource = new BehaviorSubject<any>(null);
  simulatedData$ = this.simulatedDataSource.asObservable();

  private bubbleClickSubject = new BehaviorSubject<string | null>(null);
  bubbleClick$ = this.bubbleClickSubject.asObservable();

  setBubbleClicked(widgetId: string) {
    this.bubbleClickSubject.next(widgetId);
  }
  setDrilldownData(data: any) {
    this.drilldownDataSource.next(data);
  }

  setSimulatedData(data: any) {
    this.simulatedDataSource.next(data);
  }
  setDrilldownTitle(data: any) {
    this.drilldownTitle.next(data);
  }

  getDrilldown(productId: string) {
    const payload =
    {
      "requestData": {
        "filter": {
          "product_id": [[productId]],
          "entity": "product_header"
        }
      },
      "responseList": [],
      "entity": "phi",
      "workflowId": "ABC-123",
      "endpoints": [{
        "functionName": "DrillDownService",
        "version": "1.0"
      }],
      "communicationType": "rest",
      "version": "1.0"

    };
    return this.http.post(`${this.apiUrl}/spriced/platform`, payload);
  }

  getPdf(key: string) {
    const payload = {
      functionName: 'UserManualService',
      version: '1.0',
      requestData: { key }
    };

    return this.http.post(
      `${this.apiUrl}/api/v1/phm/user-manual`,
      payload,
      { responseType: 'blob' }
    );
  }

  getNotification(userId: string): Observable<any> {
    console.log(`ConfigService: getNotification called for userId: ${userId}`);
    return this.http.get(`${this.platformUrl}/spriced/platform/notification/${userId}`);
  }
 
  getNotificationDetails(payload: { event_id: string, status: string }): Observable<any> {
    return this.http.post(`${this.platformUrl}/spriced/platform/notification/seen`, payload, { responseType: 'text' });
  }
  
  getSimulatedDrilldown(productId: string, data: any) {
    const payload = {
      "requestData": {
        "filter": {
          "attributeNames": ["product_id", "product_details"],
          "filterName": "",
          "orderBy": {},
          where: [
            {
              attributeValue: [productId],
              scope: '',
              attributeName: 'product_id',
              operator: 'IN',
            },
          ],
          "join": {},
          "entity": "product_header"
        },
        "productId": productId,
        "inputNodes": data
      },
      "responseList": [],
      "entity": "phi",
      "workflowId": "ABC-123",
      "endpoints":
        [{
          "functionName": "SimulationDrillDownService",
          "version": "1.0"
        }],
      "communicationType": "rest",
      "version": "1.0"

    }


    return this.http.post(`${this.apiUrl}/spriced/platform`, payload);
  }

  getSimulatedData(productId: string, data: any) {
    const payload = {
      "requestData": {
        "filter": {
          "attributeNames": ["product_id", "product_details"],
          "filterName": "",
          "orderBy": {},
          "where": [
            {
              attributeValue: [productId],
              "scope": "",
              "attributeName": "product_id",
              "operator": "IN"
            }
          ],
          "join": {},
          "entity": "product_header"
        },
        "productId": productId,
        "inputNodes": data
      },
      "responseList": [],
      "entity": "phi",
      "workflowId": "ABC-123",
      "endpoints": [{
        "functionName": "SimulationService",
        "version": "1.0"
      }],
      "communicationType": "rest",
      "version": "1.0"

    }
    return this.http.post(`${this.apiUrl}/spriced/platform`, payload);
  }

  downloadScores() {
    return this.http.get(`${this.apiUrl}/api/v1/phm/export-scores`, {
      responseType: 'blob',
    });
  }

  getScores() {
    return this.http.get('/assets/scores.json');
  }

  getDef() {
    return this.http.get('/assets/definitions.json');
  }

  private buildPayload(requestParamFilters: any): any {
    const currentPath = this.router.url.split('?')[0]; // Remove query params
    const dashboardName = currentPath.startsWith('/')
      ? currentPath.substring(1)
      : currentPath;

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
        const updatedValues = rawValues.filter(
          (v) =>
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
          logicalOperator: 'AND',
        };
      })
      .filter(
        (filter): filter is NonNullable<typeof filter> => filter !== null
      ); //emoves null entries from the array.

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
        orderBy: {},
      },
    };
  }

  private buildQueryParams(queryParamFilters: any): HttpParams {
    let params = new HttpParams();
    for (const key in queryParamFilters) {
      const value = queryParamFilters[key];

      if (
        key === 'slider_range' &&
        Array.isArray(value) &&
        value.length === 2
      ) {
        const start = parseInt(value[0], 10);
        const end = parseInt(value[1], 10);

        params = params.set('startRange', start.toString());
        params = params.set('endRange', end.toString());
      } else if (key === 'button') {
        params = params.set(value[0], true);
      } else {
        params = params.set(
          key,
          Array.isArray(value) ? value.join(',') : value
        );
      }
    }

    return params;
  }
  fetchData2(
    url: string,
    functionName: string,
    filters: any,
    data: any,
    method: 'post' | 'get' = 'post',
    options?: { responseType?: 'blob' | 'json'; observe?: 'body' | 'response' }
  ): Observable<any> {
    const useQueryParams = filters?.useQueryParams === true;

    // clone filters to avoid modifying the original
    const filterCopy = { ...filters };

    // Remove keys listed in deleteKeys
    if (data?.deleteKeys && Array.isArray(data.deleteKeys)) {
      data.deleteKeys.forEach((key: string) => {
        if (key in filterCopy) {
          delete filterCopy[key];
        }
      });
    }

    // Use the cloned version from here onward
    const requestData: any = {
      ...this.mergeExtraKeys(data.extraKeys),
      ...this.buildFilterPayload(filterCopy, data?.includeMasterFilter || false, data)
    };
    if (data?.costFilter?.length > 0) {
      requestData.costFilter = data.costFilter;
    }
    const payload = {
      requestData,
      "functionName": functionName,
      "communicationType": "rest",
      "version": "1.0"

    };


    const queryParams = useQueryParams
      ? this.buildQueryParams(filterCopy?.queryParams || {})
      : new HttpParams();

    const httpOptions: any = { params: queryParams, ...options };

    return method === 'post'
      ? this.http.post(this.apiUrl + url, payload, httpOptions)
      : this.http.get(this.apiUrl + url, httpOptions);
  }
  fetchData(
    url: string,
    functionName: string,
    filters: any,
    data: any,
    method: 'post' | 'get' = 'post',
    options?: { responseType?: 'blob' | 'json'; observe?: 'body' | 'response' }
  ): Observable<any> {
    const useQueryParams = filters?.useQueryParams === true;

    // clone filters to avoid modifying the original
    const filterCopy = { ...filters };

    // Remove keys listed in deleteKeys
    if (data?.deleteKeys && Array.isArray(data.deleteKeys)) {
      data.deleteKeys.forEach((key: string) => {
        if (key in filterCopy) {
          delete filterCopy[key];
        }
      });
    }

    // Use the cloned version from here onward
    const requestData: any = {
      ...this.mergeExtraKeys(data.extraKeys),
      ...this.buildFilterPayload(filterCopy, data?.includeMasterFilter || false, data)
    };
    if (data?.costFilter?.length > 0) {
      requestData.costFilter = data.costFilter;
    }
    const payload = {
      requestData,
      "responseList": [],
      "entity": "phi",
      "batchId": "test",
      "workflowId": "ABC-123",
      "endpoints": [{
        "functionName": functionName || '',
        "version": "1.0"
      }],
      "communicationType": "rest",
      "version": "1.0"

    };


    const queryParams = useQueryParams
      ? this.buildQueryParams(filterCopy?.queryParams || {})
      : new HttpParams();

    const httpOptions: any = { params: queryParams, ...options };

    return method === 'post'
      ? this.http.post(this.apiUrl + url, payload, httpOptions)
      : this.http.get(this.apiUrl + url, httpOptions);
  }

  downloadExcel(
    url: string,
    functionName: string,
    filters: any,
    data: any,
    email: string,
    options?: { responseType?: 'blob' | 'json'; observe?: 'body' | 'response' }
  ): Observable<any> {
    const modifiedFilters: { [key: string]: (string[])[] } = {};
    for (const key in filters) {
      if (Object.prototype.hasOwnProperty.call(filters, key)) {
        modifiedFilters[key] = [filters[key]];
      }
    }

    const payload = {
      userId: email,
      entity: 'ecosystem',
      filename: String(filters.project_category ?? ''),
      filter: {
        filterName: functionName,
        filterValues: modifiedFilters,
      },
    };


    const httpOptions: any = { ...options };
    const finalUrl = /^https?:\/\//.test(url) ? url : this.apiUrl + url;

    return this.http.post(finalUrl, payload, httpOptions);
  }

  //   buildFilterPayload2(
  //   filters: { [key: string]: string[] | string },
  //   includeMasterFilter = false,
  //   data: any
  // ) {
  //   const output: any = {};

  //   // handle master filter
  //   if (includeMasterFilter) {
  //     filters['masterfilter'] = ['Include'];
  //   } else {
  //      filters['masterfilter'] = ['Exclude'];
  //   }

  //   // convert normal filters
  //   Object.entries(filters).forEach(([key, values]) => {

  //     if (values == null) return;

  //     // handle string filters (do NOT wrap in [])
  //     if (typeof values === 'string') {
  //       if (values === 'All') return;
  //       output[key] = values;   // <-- no array
  //       return;
  //     }

  //     // handle array filters
  //     if (!Array.isArray(values) || values.length === 0 || values.includes('All')) {
  //       return;
  //     }

  //     // special cleaned_vertical handling
  //     if (key === 'cleaned_vertical') {
  //       values = values.map((v) =>
  //         v.toLowerCase() === 'o&g' ? 'OIL & GAS' : v.toUpperCase()
  //       );
  //     }

  //     output[key] = [values];  // normal behavior for arrays
  //   });

  //   // custom filters (keep existing behavior)
  //   if (data?.customFilters?.length) {
  //     data.customFilters.forEach((cf: any) => {
  //       if (cf.attributeName && cf.attributeValue) {
  //         output[cf.attributeName] = [cf.attributeValue];
  //       }
  //     });
  //   }

  //   // default filter
  //   if (Object.keys(output).length === 0) {
  //     output["is_active"] = [["true"]];
  //   }

  //   return {
  //     filter: output,
  //   };
  // }

  buildFilterPayload(
    filters: { [key: string]: string[] | string },
    includeMasterFilter = false,
    data: any
  ) {
    const output: any = {};

    // handle master filter
    if (includeMasterFilter) {
      filters['masterfilter'] = ['Include'];
    } else {
      delete filters['masterfilter'];
    }

    // convert normal filters
    Object.entries(filters).forEach(([key, values]) => {

      if (values == null) return;

      // handle string filters (do NOT wrap in [])
      if (typeof values === 'string') {
        if (values === 'All') return;
        output[key] = values;   // <-- no array
        return;
      }

      // handle array filters
      if (!Array.isArray(values) || values.length === 0 || values.includes('All')) {
        return;
      }

      // special cleaned_vertical handling
      if (key === 'cleaned_vertical') {
        values = values.map((v) =>
          v.toLowerCase() === 'o&g' ? 'OIL & GAS' : v.toUpperCase()
        );
      }

      output[key] = [values];  // normal behavior for arrays
    });

    // custom filters (keep existing behavior)
    if (data?.customFilters?.length) {
      data.customFilters.forEach((cf: any) => {
        if (cf.attributeName && cf.attributeValue) {
          output[cf.attributeName] = [cf.attributeValue];
        }
      });
    }

    // default filter
    if (Object.keys(output).length === 0) {
      output["is_active"] = [["true"]];
    }

    return {
      filter: output,
    };
  }


  getApi(
    url: string,
    functionName: string,
    filters: any,
    data: any,
    method: 'post' | 'get' = 'post',
    options?: { responseType?: 'blob' | 'json'; observe?: 'body' | 'response' }
  ): Observable<any> {
    const useQueryParams = filters?.useQueryParams === true;

    // clone filters to avoid modifying the original
    const filterCopy = { ...filters };

    // Remove keys listed in deleteKeys
    if (data?.deleteKeys && Array.isArray(data.deleteKeys)) {
      data.deleteKeys.forEach((key: string) => {
        if (key in filterCopy) {
          delete filterCopy[key];
        }
      });
    }

    // Use the cloned version from here onward
    const requestData: any = {
      ...this.mergeExtraKeys(data.extraKeys),
      filter: this.createPayload(
        filterCopy,
        data?.attributeNames || [],
        data?.includeMasterFilter || false,
        data
      ),
    };

    if (data?.costFilter?.length > 0) {
      requestData.costFilter = data.costFilter;
    }

    const payload = {
      functionName: functionName || '',
      version: '1.0',
      requestData,
    };

    const queryParams = useQueryParams
      ? this.buildQueryParams(filterCopy?.queryParams || {})
      : new HttpParams();

    const httpOptions: any = { params: queryParams, ...options };

    return method === 'post'
      ? this.http.post(this.apiUrl + url, payload, httpOptions)
      : this.http.get(this.apiUrl + url, httpOptions);
  }
  customApi(
    url: string,
    payload: any,
    data: any,
    method: 'post' | 'get' = 'post'
  ): Observable<any> {
    return method === 'post'
      ? this.http.post(this.apiUrl + url, payload)
      : this.http.get(this.apiUrl + url);
  }
  getSimulateConfigData() {
    return this.http.get(this.apiUrl + '/api/v1/phm/config');
  }
  saveSimulateConfigData(data: any) {
    return this.http.post(this.apiUrl + '/api/v1/phm/config', data);
  }

  // Helper function
  private mergeExtraKeys(extraKeys: any[]): any {
    if (!Array.isArray(extraKeys)) return {};
    return extraKeys.reduce((acc, obj) => ({ ...acc, ...obj }), {});
  }




  createPayload(
    filters: { [key: string]: string[] },
    attributeNames: string[] = [],
    includeMasterFilter = false,
    data: any
  ) {
    if (includeMasterFilter) {
      filters['masterfilter'] = ['Include'];
    } else {
      delete filters['masterfilter'];
    }

    const keys = Object.keys(filters);

    let where = keys
      .map((key) => {
        let values = filters[key];
        if (!values || values.length === 0 || values.includes('All')) {
          return null;
        }

        if (key === 'cleaned_vertical') {
          values = values.map((v) =>
            v.toLowerCase() === 'o&g' ? 'OIL & GAS' : v.toUpperCase()
          );
        }

        return {
          attributeName: key,
          operator: 'IN',
          attributeValue: values,
          logicalOperator: '',
        };
      })
      .filter(Boolean)
      .map((condition, index, arr) => ({
        ...condition!,
        logicalOperator: index === arr.length - 1 ? '' : 'AND',
      }));

    // merge data.customFilters if present
    if (data?.customFilters?.length) {
      if (where.length > 0) {
        where[where.length - 1].logicalOperator = 'AND';
      }

      const custom = data.customFilters.map((cf: any, index: number) => ({
        ...cf,
        logicalOperator: index === data.customFilters.length - 1 ? '' : 'AND',
      }));
      where = [...where, ...custom];
    }

    return {
      attributeNames,
      where,
      join: {},
      orderBy: data.orderBy || {},
    };
  }

  saveFutureExpectations(payload: any, url: string) {
    const finalPayload = {
      requestData: payload,
      "responseList": [],
      "entity": "phi",
      "workflowId": "ABC-123",
      "endpoints": [
        {
          "functionName": "ProductMetricsDrilldownInsertAndUpdateService",
          "version": "1.0"
        }
      ],
      "communicationType": "rest",
      "version": "1.0"
    }
    return this.http.post(this.apiUrl + url, finalPayload);
  }

  getConfigData(url: string) {
    return this.http.get(url);
  }

  saveData(payload: any, source: string, data: any, email: string) {
    const finalPayload = {
      requestData: {
        ...(data.saveKey !== 'user_revenue' ? { source } : {}),
        created_by: email,
        [data.saveKey]: payload,
      },
      "responseList": [],
      "entity": "phi",
      "workflowId": "ABC-123",
      "endpoints": [
        {
          "functionName": data.saveFunction,
          "version": "1.0"
        }
      ],
      "communicationType": "rest",
      "version": "1.0"
    }
    return this.http.post(this.apiUrl + data.saveUrl, finalPayload);
  }

  upload(file: File, url: string, projectCategory: string, email: string): Observable<any> {
    return this.http.post(
      this.apiUrl + url + '/' + projectCategory + '/' + email,
      file, // send the File (Blob) directly as the body
      {
        headers: new HttpHeaders({
          'Content-Type': 'application/octet-stream',
        }),
        withCredentials: true, // keep if you rely on cookies; otherwise remove
        responseType: 'json',
      }
    );
  }

  getConfig(
    url: string,
    filters?: any,
    method: 'get' | 'post' = 'post',
    isTable = false
  ): Observable<any> {
    const currentPath = this.router.url.split('?')[0];
    const dashboardName = currentPath.startsWith('/')
      ? currentPath.substring(1)
      : currentPath;

    // --- Special handling for simulate2 ---
    if (dashboardName.includes('simulate2')) {
      const queryParamFilters: any = {};
      const payload: any = {};

      if (filters) {
        // Split filters vs. extra payload
        for (const key in filters) {
          if (['cleaned_vertical', 'final_em', 'new_year'].includes(key)) {
            // filters → query params
            if (key === 'cleaned_vertical')
              queryParamFilters['segment'] = filters[key];
            else if (key === 'final_em')
              queryParamFilters['platform'] = filters[key];
            else if (key === 'new_year')
              queryParamFilters['year'] = filters[key];
          } else {
            // everything else → payload
            payload[key] = filters[key];
          }
        }
      }

      // Remove "All" values from query params
      for (const key in queryParamFilters) {
        if (
          Array.isArray(queryParamFilters[key]) &&
          queryParamFilters[key].includes('All')
        ) {
          delete queryParamFilters[key];
        }
      }

      const httpParams = this.buildQueryParams(queryParamFilters);

      // GET → only query params
      if (method === 'get') {
        return this.http.get<any>(url, { params: httpParams });
      }

      // POST → filters in query params, rest in payload
      return this.http.post<any>(url, payload, { params: httpParams });
    }

    // --- Default handling for other dashboards ---
    const useQueryParams = filters?.useQueryParams === true;

    if (filters && 'useQueryParams' in filters) {
      delete filters.useQueryParams;
    }

    const payload = this.buildPayload(filters?.requestParams || filters || {});
    const queryParams = useQueryParams
      ? this.buildQueryParams(filters?.queryParams || {})
      : new HttpParams();

    if (!!isTable && !dashboardName.includes('simulate2')) {
      payload.filter.where = payload.filter.where.filter(
        (elm: any) => elm.attributeName === 'customer_spec'
      );
    }

    return method === 'post'
      ? this.http.post<any>(url, payload, { params: queryParams })
      : this.http.get<any>(url, { params: queryParams });
  }

  getDropdownOptions(url: string, payload: any): Observable<any> {
    return this.http.post(url, payload);
  }

  getData(url: string) {
    return this.http.get(url);
  }
}
