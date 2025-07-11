import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GlobalFilterService {
  private filters: { [key: string]: any[] } = {};
  private filterSubject = new BehaviorSubject<{ [key: string]: any[] }>({});
  filter$ = this.filterSubject.asObservable();

  updateFilterSelection(key: string, values: any[]): void {
    this.filters[key] = values;

    // Emits the updated full object
    this.filterSubject.next({ ...this.filters });
  }

  getCurrentFilters(): { [key: string]: any[] } {
    return { ...this.filters };
  }
}
