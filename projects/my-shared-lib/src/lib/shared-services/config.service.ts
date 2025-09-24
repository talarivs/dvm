import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../../my-app/src/environments/environment';
import { users } from '../../../../my-app/public/assets/role-map/role-map';
import { RoleMenu } from '../../../../my-app/public/assets/role-map/user-role';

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

  // Add these private helpers/fields INSIDE the ConfigService class:

/** Cache of last SFE meta derived from requestDataOverride */

private uiToApiKey(k: string): string {
  // mirror the mapping you used in the filter component
  const map: Record<string, string> = {
    productPlatform: 'product_platform',
    productCategory: 'product_category',
    quarterYear:     'quarter_year',

    // the two important UI keys from your config:
    cleaned_vertical: 'product_category',
    final_em:         'productPortfolio',
  };
  return map[k] ?? k;
}



private extractSfeMetaFromOverride(override: any): Partial<SfeMeta> {
  const out: Partial<SfeMeta> = {};
  const where = override?.filter?.where;
  if (!Array.isArray(where)) return out;

  for (const cond of where) {
    const key  = cond?.attributeName as keyof SfeMeta;
    const vals = cond?.attributeValue;
    if (!key || !Array.isArray(vals) || vals.length === 0 || vals[0] === 'All') continue;
    if (['quarter_year','product_platform','product_category','productPortfolio','product_id'].includes(key)) {
      out[key] = vals[0];
    }
  }
  return out;
}
private cacheSfeMetaFromOverride(override: any): void {
  const meta = this.extractSfeMetaFromOverride(override);
  // merge only defined keys so we don't overwrite good values with empty
  this.sfeMetaCache = { ...this.sfeMetaCache, ...meta };
  console.log('[SFE] meta cached from override:', this.sfeMetaCache);
}



  constructor(private http: HttpClient) { }

  getDashboardConfig(configFileName: string): Observable<any> {
    return this.http.get(`/assets/dashboard-config/${configFileName}`);
  }

  getRole(email: string): Observable<string> {
    const user = users.find(u => u.Email.toLowerCase() === email.toLowerCase());
    return of(user ? user.Role : '');
  }


  getMenu(role: string): Observable<string[]> {
    return of(RoleMenu[role] || []);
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
    console.log("input setSimulatedData",data);
    this.simulatedDataSource.next(data);
  }
  setDrilldownTitle(data: any) {
    this.drilldownTitle.next(data);
  }
  getDrilldown(productId: string) {
    const payload = {
      functionName: 'DrillDownService',
      version: '1.0',
      requestData: {
        filter: {
          attributeNames: [
            'product_id',
            'segment_code',
            'market_segment',
            'product_details',
            'base_cost_components',
            'key_buying_factors',
          ],
          filterName: '',
          orderBy: {},
          where: [
            {
              attributeValue: [productId],
              scope: '',
              attributeName: 'product_id',
              operator: 'IN',
            },
          ],
          join: {},
          entity: 'product_header',
        },
      },
    };
    return this.http.post(`${this.apiUrl}/api/v1/phm`, payload);
  }
  

  getSimulatedDrilldown(productId: string, data: any) {
    const payload = {
      functionName: 'SimulationDrillDownService',
      version: '1.0',
      requestData: {
        filter: {
          attributeNames: ['product_id', 'product_details'],
          filterName: '',
          orderBy: {},
          where: [
            {
              attributeValue: [productId],
              scope: '',
              attributeName: 'product_id',
              operator: 'IN',
            },
          ],
          join: {},
          entity: 'product_header',
        },
        productId: productId,
        inputNodes: data,
      },
    };
    return this.http.post(`${this.apiUrl}/api/v1/phm`, payload);
  }
  getSimulatedData(productId: string, data: any) {
    const payload = {
      functionName: 'SimulationService',
      version: '1.0',
      requestData: {
        filter: {
          attributeNames: ['product_id', 'product_details'],
          filterName: '',
          orderBy: {},
          where: [
            {
              attributeValue: [productId],
              scope: '',
              attributeName: 'product_id',
              operator: 'IN',
            },
          ],
          join: {},
          entity: 'product_header',
        },
        productId: productId,
        inputNodes: data,
      },
    };
    return this.http.post(`${this.apiUrl}/api/v1/phm`, payload);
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

  // Put inside ConfigService class
setSfeMetaFromSelections(selections: Record<string, string[]>) {
  const meta: Partial<SfeMeta> = { ...this.sfeMetaCache };

  for (const [uiKey, vals] of Object.entries(selections)) {
    const apiKey = this.uiToApiKey(uiKey);
    // ignore ["All"] and empty
    const v = Array.isArray(vals) && vals.length > 0 && vals[0] !== 'All' ? vals[0] : undefined;

    if (!v) continue;

    if (apiKey === 'quarter_year'
      || apiKey === 'product_platform'
      || apiKey === 'product_category'
      || apiKey === 'productPortfolio'
      || apiKey === 'product_id') {
      meta[apiKey] = v;
    }
  }

  this.sfeMetaCache = meta;
  console.log('[SFE] meta cached from selections:', this.sfeMetaCache);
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

getApi(
  url: string,
  functionName:string,
  filters: any,
  data: any,
  method: 'post' | 'get' = 'post',
  options?: { responseType?: 'blob' | 'json'; observe?: 'body' | 'response' }
): Observable<any> {
  const useQueryParams = filters?.useQueryParams === true;

  let payload: any;
  if (data?.costFilter != null) {
    payload = {
      functionName:functionName || '',
      version: '1.0',
      requestData: {
        costFilter: data.costFilter || null,
        filter: this.createPayload(filters, data.attributeNames || [], data.includeMasterFilter || false),
      },
    };
  } else {
    payload = {
      functionName: functionName || '',
      version: '1.0',
      requestData: {
        filter: this.createPayload(filters, data?.attributeNames || [], data?.includeMasterFilter || false),
      },
    };
  }

  const queryParams = useQueryParams
    ? this.buildQueryParams(filters?.queryParams || {})
    : new HttpParams();

  // Merge extra HTTP options (responseType, observe, headers, etc.)
  const httpOptions: any = { params: queryParams, ...options };
  return method === 'post'
    ? this.http.post(this.apiUrl + url, payload, httpOptions,)
    : this.http.get(this.apiUrl + url, httpOptions);
}



getApi2(
  url: string,
  filters?: any,
  data?: {
    functionName?: string;
    attributeNames?: string[];
    includeMasterFilter?: boolean;
    costFilter?: any;
    requestDataOverride?: any;
  },
  method: 'post' | 'get' = 'post'
): Observable<any> {
  console.log('data', data);

  const useQueryParams = filters?.useQueryParams === true;
  const finalUrl = /^https?:\/\//i.test(url) ? url : this.apiUrl + url;

  let payload: any;

  if (data?.requestDataOverride) {
    // ✅ Cache SFE meta once
    this.cacheSfeMetaFromOverride(data.requestDataOverride);

    payload = {
      functionName: data.functionName || '',
      version: '1.0',
      requestData: data.requestDataOverride,
    };
  } else if (data?.costFilter != null) {
    payload = {
      functionName: data.functionName || '',
      version: '1.0',
      requestData: {
        costFilter: data.costFilter || null,
        filter: this.createPayload(
          filters,
          data.attributeNames || [],
          data.includeMasterFilter || false
        ),
      },
    };
  } else {
    payload = {
      functionName: data?.functionName || '',
      version: '1.0',
      requestData: {
        filter: this.createPayload(
          filters,
          data?.attributeNames || [],
          data?.includeMasterFilter || false
        ),
      },
    };
  }

  const queryParams = useQueryParams
    ? this.buildQueryParams(filters?.queryParams || {})
    : new HttpParams();

  return method === 'post'
    ? this.http.post<any>(finalUrl, payload, { params: queryParams })
    : this.http.get<any>(finalUrl, { params: queryParams });
}



  createPayload(filters: { [key: string]: string[] }, attributeNames: string[] = [], includeMasterFilter = false) {

    if (includeMasterFilter) {
      filters['masterfilter'] = ['Include'];

    }
    else {
      delete filters['masterfilter'];

    }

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

  getConfigData(url: string) {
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
    return this.http.post(this.apiUrl + url, finalPayload);
  }



saveFutureExpectations(meta: SfeMeta, drillDownTree: any[], url: string): Observable<any>;
saveFutureExpectations(drillDownTree: any[], url: string): Observable<any>;

// IMPLEMENTATION
saveFutureExpectations(
  a: SfeMeta | any[],
  b: any[] | string,
  c?: string
): Observable<any> {
  let noob: Partial<SfeMeta>;
  let drillDownTree: any[];
  let url: string;

  if (Array.isArray(a)) {
    // Called as (drillDownTree, url)
    drillDownTree = a;
    url = b as string;
    // Use cached meta from getApi2(requestDataOverride)
    noob = this.sfeMetaCache || {};
  } else {
    // Called as (meta, drillDownTree, url)
    noob = a as SfeMeta;
    drillDownTree = b as any[];
    url = c as string;
  }

   const meta = this.sfeMetaCache || {};
   console.log("meta inside set future expectations" , meta);

  const finalPayload = {
    stateVariable: {
      workflowId: 252,
      transactionStateStore: {}
    },
    requestData: {
      // required
      quarter_year: meta.quarter_year || '',
      // optional
      ...(meta.product_id ? { product_id: meta.product_id } : {}),
      ...(meta.product_category ? { product_category: meta.product_category } : {}),
      ...(meta.product_platform ? { product_platform: meta.product_platform } : {}),
      ...(meta.productPortfolio ? { productPortfolio: meta.productPortfolio } : {}),
      // tree
      drillDownTree
    },
    responseData: {},
    entity: 'phi',
    batchId: '3e2b4f5d-8a1b-49e5-935a-76d9f9cfa2d4',
    workflowId: 'a6721d71-18fb-4b88-b97b-2337c5438799',
    endpoints: {
      Survey_history: [
        { version: '1.0', functionName: 'ProductMetricsDrilldownInsertUpdate' }
      ]
    },
    communicationType: 'rest',
    version: '1.0'
  };

  return this.http.post(this.apiUrl + url, finalPayload);
}

  upload(file: File, url: string): Observable<any> {
    return this.http.post(
      this.apiUrl + url,
      file, // send the File (Blob) directly as the body
      {
        headers: new HttpHeaders({ 'Content-Type': 'application/octet-stream' }),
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
            if (key === 'cleaned_vertical') queryParamFilters['segment'] = filters[key];
            else if (key === 'final_em') queryParamFilters['platform'] = filters[key];
            else if (key === 'new_year') queryParamFilters['year'] = filters[key];
          } else {
            // everything else → payload
            payload[key] = filters[key];
          }
        }
      }

      // Remove "All" values from query params
      for (const key in queryParamFilters) {
        if (Array.isArray(queryParamFilters[key]) && queryParamFilters[key].includes('All')) {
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
    return this.http.get(url)
  }
}
