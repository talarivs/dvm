import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class GlobalService {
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
}
