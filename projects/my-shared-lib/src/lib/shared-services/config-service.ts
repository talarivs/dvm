import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  apiUrl: any;

  constructor(private http: HttpClient) { }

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
    return this.http.get('/assets/bubblechart.json')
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

  getChartData(segment: string[]) {
    return this.http.post(`${this.apiUrl}/chart-data`, { marketSegment: segment })
    // return this.http.get(`/assets/all.json`)

  }
  //   getSimulatedData(productId: string, data: any) {
  //     const encodedProductId = encodeURIComponent(productId);
  //     return this.http.post(`${this.apiUrl}/actual-and-simulation?productId=${encodedProductId}`, data)
  //   }
  //   getSimulatedDrilldown(productId: string, data: any) {
  //     const encodedProductId = encodeURIComponent(productId);
  //     return this.http.post(`${this.apiUrl}/drill-down?productId=${encodedProductId}`, data)
  //   }
  //   getChartData(segment: string[]) {
  //     return this.http.post(`${this.apiUrl}/chart-data`, { marketSegment: segment })
  //     // return this.http.get(`/assets/all.json`)

  //   }
  //   getMarketSeg() {
  //     return this.http.get(`${this.apiUrl}/drop-down/market-segment`)
  //   }
  //   getEngineModel(marketSeg: string[]) {
  //     return this.http.post(`${this.apiUrl}/drop-down/engine-model`, { marketSegment: marketSeg })
  //   }
  //   getDrilldown(productId: string) {
  //     const encodedProductId = encodeURIComponent(productId);
  //     const url = `${this.apiUrl}/drill-down?productId=${encodedProductId}`;
  //     return this.http.get(url);
  //   }
  //   downloadScores() {
  //     return this.http.get(`${this.apiUrl}/export-scores`, {
  //       responseType: 'blob',
  //     });
  //   }
}

