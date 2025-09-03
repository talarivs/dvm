import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../../../my-app/src/environments/environment';

@Injectable({ providedIn: 'root' })
export class GlobalService {
  constructor(private http: HttpClient) { }
  apiUrl = environment.apiUrl;
  private filterSubject = new BehaviorSubject<any>([{
    attributeName: 'final_em',
    operator: 'IN',
    attributeValue: []
  },
  {
    attributeName: 'cleaned_vertical',
    operator: 'IN',
    attributeValue: [],
    logicalOperator: 'AND'
  }]);
  filters$ = this.filterSubject.asObservable();
  defaultWhere: any[] = [
    {
      attributeName: 'final_em',
      operator: 'IN',
      attributeValue: []
    },
    {
      attributeName: 'cleaned_vertical',
      operator: 'IN',
      attributeValue: [],
      logicalOperator: 'AND'
    }
  ];
  setFilters(filters: any) {
    this.defaultWhere = filters;
    this.filterSubject.next(filters);
  }
  getCurrentFilters() {
    return this.filterSubject.getValue();
  }
  getMarketSeg() {
    const payload = {
      functionName: 'DropdownMarketSegmentRead',
      version: '1.0',
      requestData: {
        filter: {
          attributeNames: ['market_segment'],
          filterName: '',
          orderBy: {},
          where: [
            {
              attributeValue: [],
              scope: '',
              attributeName: 'product_category',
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
  getEngineModel(marketSeg: string[]) {
    const payload = {
      functionName: 'DropdownEngineModelRead',
      version: '1.0',
      requestData: {
        filter: {
          attributeNames: ['product_category'],
          filterName: '',
          orderBy: {},
          where: [
            {
              attributeValue: marketSeg,
              scope: '',
              attributeName: 'market_segment',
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
updateFilterSelection(
  newFilters: { [key: string]: string[] } = {},
  widgetId?: string
): void {    // Always include default platform and segment
    const where: any[] = [...this.defaultWhere];

    // Add additional filters dynamically
    if (newFilters) {
      Object.keys(newFilters).forEach(key => {
        const value = newFilters[key];
        if (value && value.length) {
          where.push({
            attributeName: key,
            operator: 'IN',
            attributeValue: value,
            logicalOperator: 'AND'
          });
        }
      });
    }

    // Construct final payload
    const payload = {
      filter: {
        where,
        join: {},
        orderBy: {}
      },
      widgetId:widgetId
    };
    this.filterSubject.next(payload);
  }

}
