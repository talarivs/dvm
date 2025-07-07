import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
@Injectable({
  providedIn: 'root'
})

export class ConfigService {

  constructor(private http: HttpClient) { }
  // apiUrl = environment.apiUrl;

  private drilldownDataSource = new BehaviorSubject<any>(null);
  drilldownData$ = this.drilldownDataSource.asObservable();

  private drilldownTitle = new BehaviorSubject<any>(null);
  drilldownTiltle$ = this.drilldownTitle.asObservable();

  private simulatedDataSource = new BehaviorSubject<any>(null);
  simulatedData$ = this.drilldownDataSource.asObservable();

  setDrilldownData(data: any) {
    this.drilldownDataSource.next(data);
  }

  setSimulatedData(data: any) {
    this.simulatedDataSource.next(data);
  }
  setDrilldownTitle(data: any) {
    this.drilldownTitle.next(data);
  }

  getConfig() {
    return this.http.get('/assets/quad-axis-chart-data/quad-bubble-chart-config.json')
  }
  getScores() {
    return this.http.get('/assets/scores.json')
  }
  getDef() {
    return this.http.get('/assets/definitions.json')
  }
  getData(url: string) {
    return this.http.get(url)
  }
 
}

