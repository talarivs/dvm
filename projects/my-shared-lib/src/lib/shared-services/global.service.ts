import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../../../my-app/src/environments/environment';

@Injectable({ providedIn: 'root' })
export class GlobalService {
  constructor(private http: HttpClient) {}
  apiUrl = environment.apiUrl;
 private filterSubject = new BehaviorSubject<any>({
    platform: ['All'],
    segment: ['All']
  });  
  filters$ = this.filterSubject.asObservable();

  setFilters(filters: { platform: string[], segment: string[] }) {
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
}
