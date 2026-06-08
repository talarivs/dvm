import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { buildSelfServiceApiUrl, unwrapArray, unwrapObject } from './self-service-api.utils';

@Injectable({
  providedIn: 'root',
})
export class SelfServiceDashboardService {
  private static readonly DRAFT_STORAGE_KEY = 'dvm.selfService.dashboardDraft';
  private static readonly DASHBOARDS_STORAGE_KEY = 'dvm.selfService.savedDashboards';

  constructor(private readonly http: HttpClient) {}

  getDraft<T>(): Observable<T | null> {
    return this.http
      .get<unknown>(buildSelfServiceApiUrl('/api/dvm/self-service/dashboards/draft'))
      .pipe(
        map((response) => unwrapObject<T>(response)),
        catchError(() => of(this.readLocalDraft<T>())),
      );
  }

  saveDraft<T>(draft: T): Observable<T> {
    return this.http
      .put<unknown>(buildSelfServiceApiUrl('/api/dvm/self-service/dashboards/draft'), draft)
      .pipe(
        map((response) => unwrapObject<T>(response) || draft),
        catchError(() => {
          this.writeLocalDraft(draft);
          return of(draft);
        }),
      );
  }

  listDashboards<T>(): Observable<T[]> {
    return this.http
      .get<unknown>(buildSelfServiceApiUrl('/api/dvm/self-service/dashboards'))
      .pipe(
        map((response) => {
          const items = unwrapArray<T>(response, ['items', 'data', 'results', 'dashboards']);
          return items.length ? items : this.readLocalDashboards<T>();
        }),
        catchError(() => of(this.readLocalDashboards<T>())),
      );
  }

  getDashboard<T>(dashboardId: string): Observable<T | null> {
    return this.http
      .get<unknown>(buildSelfServiceApiUrl(`/api/dvm/self-service/dashboards/${encodeURIComponent(dashboardId)}`))
      .pipe(
        map((response) => unwrapObject<T>(response)),
        catchError(() => of(this.readLocalDashboards<T>().find((item: any) => item?.id === dashboardId) || null)),
      );
  }

  saveDashboard<T extends { id?: string }>(dashboard: T): Observable<T> {
    const dashboardId = (dashboard as any)?.id;
    const request = dashboardId
      ? this.http.put<unknown>(
          buildSelfServiceApiUrl(`/api/dvm/self-service/dashboards/${encodeURIComponent(dashboardId)}`),
          dashboard,
        )
      : this.http.post<unknown>(
          buildSelfServiceApiUrl('/api/dvm/self-service/dashboards'),
          dashboard,
        );

    return request.pipe(
      map((response) => {
        const saved = unwrapObject<Record<string, unknown>>(response) || {};
        return { ...dashboard, ...saved } as T;
      }),
      catchError(() => {
        const next = this.upsertLocalDashboard(dashboard as T & { id?: string });
        return of(next);
      }),
    );
  }

  deleteDashboard(dashboardId: string): Observable<void> {
    return this.http
      .delete<void>(buildSelfServiceApiUrl(`/api/dvm/self-service/dashboards/${encodeURIComponent(dashboardId)}`))
      .pipe(
        catchError(() => {
          this.writeLocalDashboards(this.readLocalDashboards().filter((item: any) => item?.id !== dashboardId));
          return of(void 0);
        }),
      );
  }

  publishDashboard(dashboardId: string): Observable<{ publishedAt?: string } | null> {
    return this.http
      .post<{ publishedAt?: string }>(
        buildSelfServiceApiUrl(`/api/dvm/self-service/dashboards/${encodeURIComponent(dashboardId)}/publish`),
        {},
      )
      .pipe(
        map((response) => unwrapObject<{ publishedAt?: string }>(response) || response),
        catchError(() => of({ publishedAt: new Date().toISOString() })),
      );
  }

  unpublishDashboard(dashboardId: string): Observable<unknown> {
    return this.http
      .post(
        buildSelfServiceApiUrl(`/api/dvm/self-service/dashboards/${encodeURIComponent(dashboardId)}/unpublish`),
        {},
      )
      .pipe(catchError(() => of(null)));
  }

  replaceLocalDashboardCache<T>(dashboards: T[]): void {
    this.writeLocalDashboards(dashboards);
  }

  private readLocalDraft<T>(): T | null {
    try {
      const raw = window.localStorage.getItem(SelfServiceDashboardService.DRAFT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private writeLocalDraft<T>(draft: T): void {
    try {
      window.localStorage.setItem(
        SelfServiceDashboardService.DRAFT_STORAGE_KEY,
        JSON.stringify(draft),
      );
    } catch {
      // Best-effort fallback only.
    }
  }

  private readLocalDashboards<T>(): T[] {
    try {
      const raw = window.localStorage.getItem(SelfServiceDashboardService.DASHBOARDS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private writeLocalDashboards<T>(dashboards: T[]): void {
    try {
      window.localStorage.setItem(
        SelfServiceDashboardService.DASHBOARDS_STORAGE_KEY,
        JSON.stringify(dashboards),
      );
    } catch {
      // Best-effort fallback only.
    }
  }

  private upsertLocalDashboard<T extends { id?: string }>(dashboard: T): T {
    const current = this.readLocalDashboards<T>();
    if (!dashboard.id) {
      const next = [dashboard, ...current];
      this.writeLocalDashboards(next);
      return dashboard;
    }
    const next = current.some((item) => item.id === dashboard.id)
      ? current.map((item) => (item.id === dashboard.id ? dashboard : item))
      : [dashboard, ...current];
    this.writeLocalDashboards(next);
    return dashboard;
  }
}
