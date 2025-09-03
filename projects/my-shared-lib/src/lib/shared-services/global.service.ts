import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../../../my-app/src/environments/environment';

@Injectable({ providedIn: 'root' })
export class GlobalService {
  constructor(private http: HttpClient) { }
  apiUrl = environment.apiUrl;
  defaultWhere: any = { filter: [] };
  private filterSubject = new BehaviorSubject<any>({ filters: [] });
  filters$ = this.filterSubject.asObservable();

  setFilters(filters: any) {
    this.defaultWhere = filters;
    console.log(filters)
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
  ): void {
    const where: any = this.defaultWhere ? { ...this.defaultWhere } : {};

    Object.keys(newFilters).forEach((key) => {
      if (newFilters[key] && newFilters[key].length) {
        where[key] = newFilters[key];
      }
    });

    const payload = {
      filter: where,
      widgetId,
    };

    this.filterSubject.next(payload);
  }

  resetFilterSelection(): void {
    this.filterSubject.next({
      ...this.defaultWhere,
      widgetId: '',
    });
  }
}
