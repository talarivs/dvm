import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';
import { environment } from '../../../../my-app/src/environments/environment';

@Injectable({ providedIn: 'root' })
export class GlobalService {
  allFilters: any;
  constructor(private http: HttpClient) { }
  apiUrl = environment.apiUrl;
  defaultWhere: any = { filter: [] };
  globalFilters: any = { filter: [] };
  customFilters: any = { filter: [] };
  private filterSubject = new BehaviorSubject<any>({ filters: [] });
  filters$ = this.filterSubject.asObservable();

  private scenarioGenerationSubject = new Subject<any>();
  scenarioGeneration$ = this.scenarioGenerationSubject.asObservable();

  private resetSubject = new Subject<void>();
  reset$ = this.resetSubject.asObservable();
  resetNotify() {
    this.allFilters={};
    this.resetSubject.next(); 
  }

  setFilters(filters: any) {
    this.defaultWhere.filter = { ...filters.filter, ...this.customFilters.filter };
    this.globalFilters = { ...filters }
    this.allFilters=this.defaultWhere;
    this.filterSubject.next(this.defaultWhere);
  }

  generateScenarios(payload: any) {
    this.scenarioGenerationSubject.next(payload);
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
  getYear() {
    const payload = {
      functionName: 'YearDropDownReadService',
      version: '1.0',
      requestData: {
        filter: {
          orderBy: {},
          where: [],
          join: {},
        },
      },
    };
    return this.http.post(`${this.apiUrl}/api/v1/phm`, payload);
  }
  updateFilterSelection(
    newFilters: { [key: string]: string[] } = {},
    widgetId?: string,
  ): void {
    // Ensure we always work inside the filter object
    const where: any = this.allFilters?.filter
      ? { ...this.allFilters.filter }
      : {};

    // Merge new filters into filter
    Object.keys(newFilters).forEach((key) => {
      const values = newFilters[key];
      where[key] = values;
    });

    this.customFilters.filter = {
      ...newFilters
    };
    
    this.allFilters= this.customFilters;

    // Build final payload
    const payload = {
      filter: where,
      widgetId
    };
    this.filterSubject.next(payload);
  }
  getAllFilters()
  {
    return this.allFilters
  }
  resetFilterSelection(empty = false, reset = false): void {
    if (reset) {
      const { cleaned_vertical, final_em, new_year, ...remainingFilters } = this.customFilters.filter;

      this.customFilters = {
        ...this.customFilters,
        filter: { ...remainingFilters }
      };
      this.defaultWhere = { filter: [] };
      this.globalFilters = { filter: [] };
    }

    if (empty) {
      this.customFilters = { filter: [] };
    }
    const filtersToSend = empty ? this.globalFilters : this.customFilters;

    this.filterSubject.next({
      ...filtersToSend,
      widgetId: '',
    });
  }
}
