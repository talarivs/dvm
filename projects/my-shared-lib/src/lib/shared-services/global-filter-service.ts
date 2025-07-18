import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GlobalFilterService {
  private filters: any = {
    queryParams: {},
    requestParams: {}
  };
  private filterSubject = new BehaviorSubject<{ [key: string]: any[] }>({});
  filter$ = this.filterSubject.asObservable();

  updateFilterSelection(key: string, values: any[], isQueryParam = false): void {
    if (isQueryParam) {
      this.filters.queryParams[key] = values;
    } else {
      this.filters.requestParams[key] = values;
    }

    // Emits the updated full object
    this.filterSubject.next(this.filters);
  }

  getCurrentFilters(): any {
    return this.filters;
  }
  updateAllFilters(newFilters: any): void {
  this.filters = newFilters;
  this.filterSubject.next(this.filters);
}
}
