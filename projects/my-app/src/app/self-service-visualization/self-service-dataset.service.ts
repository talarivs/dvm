import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
  buildSelfServiceApiUrl,
  extractStringArray,
  getSelfServiceUploadApiUrl,
  unwrapArray,
  unwrapObject,
} from './self-service-api.utils';

export interface DatasetFormulaPayload {
  computedColumns: Array<{ name: string; expression: string }>;
  rowFilter: string;
  customAggregations: Array<{ key: string; label: string; expression: string }>;
}

export interface EntityFilterPayload {
  operator: string;
  attributeName: string;
  attributeValue: string[];
  logicalOperator: string;
}

export interface ExecuteEntityQueryPayload {
  entityName: string;
  attributesList?: string[];
  filterList?: EntityFilterPayload[];
}

interface DatasetUploadResponse {
  datasetId?: string;
  fileName?: string;
  columns?: Array<{ name: string; type?: string }>;
  rowCount?: number;
  previewRows?: Array<Record<string, unknown>>;
}

@Injectable({
  providedIn: 'root',
})
export class SelfServiceDatasetService {
  private static readonly DATASET_FORMULAS_STORAGE_KEY = 'dvm.selfService.datasetFormulas';

  constructor(private readonly http: HttpClient) {}

  uploadDataset(files: File[]): Observable<DatasetUploadResponse | null> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('file', file, file.name);
    });

    return this.http
      .post<DatasetUploadResponse>(
        getSelfServiceUploadApiUrl(),
        formData,
      )
      .pipe(
        map((response) => unwrapObject<DatasetUploadResponse>(response, ['data']) || response),
        catchError(() => of(null)),
      );
  }

  getEntities(entityGroup = 'NontimeSeriesEntities'): Observable<string[]> {
    return this.http
      .get<unknown>(buildSelfServiceApiUrl(`/getAllEntities/${encodeURIComponent(entityGroup)}`))
      .pipe(map((response) => extractStringArray(response)));
  }

  getEntityRows(
    entityName: string,
  ): Observable<Array<Record<string, unknown>>> {
    return this.http
      .post<unknown>(
        buildSelfServiceApiUrl(`/${encodeURIComponent(entityName)}/dynamic_filter`),
        { uuid: null },
      )
      .pipe(
        map((response) => unwrapArray<Record<string, unknown>>(response, ['data', 'items', 'results'])),
      );
  }

  executeEntityQuery(payload: ExecuteEntityQueryPayload): Observable<Array<Record<string, unknown>>> {
    return this.http
      .post<unknown>(
        buildSelfServiceApiUrl('/persistComputedColumn'),
        payload,
      )
      .pipe(
        map((response) => unwrapArray<Record<string, unknown>>(response, ['data', 'items', 'results'])),
      );
  }

  getDatasetPreview(datasetId: string): Observable<unknown> {
    return this.http.get(
      buildSelfServiceApiUrl(`/api/dvm/self-service/datasets/${encodeURIComponent(datasetId)}/preview`),
    );
  }

  getDatasetRows(datasetId: string, offset = 0, limit = 10000): Observable<unknown> {
    const params = new HttpParams()
      .set('offset', String(offset))
      .set('limit', String(limit));

    return this.http.get(
      buildSelfServiceApiUrl(`/api/dvm/self-service/datasets/${encodeURIComponent(datasetId)}/rows`),
      { params },
    );
  }

  deleteDataset(datasetId: string): Observable<void> {
    return this.http
      .delete<void>(
        buildSelfServiceApiUrl(`/api/dvm/self-service/datasets/${encodeURIComponent(datasetId)}`),
      )
      .pipe(catchError(() => of(void 0)));
  }

  getFormulas(datasetId: string | null, fileName: string): Observable<DatasetFormulaPayload> {
    if (!datasetId) {
      return of(this.readLocalFormulas(fileName));
    }

    return this.http
      .get<DatasetFormulaPayload>(
        buildSelfServiceApiUrl(`/api/dvm/self-service/datasets/${encodeURIComponent(datasetId)}/formulas`),
      )
      .pipe(
        map((response) => this.normalizeFormulaPayload(response)),
        catchError(() => of(this.readLocalFormulas(fileName))),
      );
  }

  saveFormulas(
    datasetId: string | null,
    fileName: string,
    payload: DatasetFormulaPayload,
  ): Observable<DatasetFormulaPayload> {
    if (!datasetId) {
      this.writeLocalFormulas(fileName, payload);
      return of(payload);
    }

    return this.http
      .put<DatasetFormulaPayload>(
        buildSelfServiceApiUrl(`/api/dvm/self-service/datasets/${encodeURIComponent(datasetId)}/formulas`),
        payload,
      )
      .pipe(
        map((response) => this.normalizeFormulaPayload(response)),
        catchError(() => {
          this.writeLocalFormulas(fileName, payload);
          return of(payload);
        }),
      );
  }

  syncToDeam(payload: Record<string, unknown>): Observable<unknown> {
    return this.http.post(
      buildSelfServiceApiUrl('/api/deam/upload'),
      payload,
    );
  }

  private normalizeFormulaPayload(response: DatasetFormulaPayload | null | undefined): DatasetFormulaPayload {
    return {
      computedColumns: Array.isArray(response?.computedColumns) ? response!.computedColumns : [],
      rowFilter: typeof response?.rowFilter === 'string' ? response.rowFilter : '',
      customAggregations: Array.isArray(response?.customAggregations) ? response!.customAggregations : [],
    };
  }

  private readLocalFormulas(fileName: string): DatasetFormulaPayload {
    try {
      const raw = window.localStorage.getItem(SelfServiceDatasetService.DATASET_FORMULAS_STORAGE_KEY);
      const all = raw ? JSON.parse(raw) : {};
      const entry = all?.[fileName];
      return this.normalizeFormulaPayload(entry);
    } catch {
      return this.normalizeFormulaPayload(undefined);
    }
  }

  private writeLocalFormulas(fileName: string, payload: DatasetFormulaPayload): void {
    if (!fileName) {
      return;
    }

    try {
      const raw = window.localStorage.getItem(SelfServiceDatasetService.DATASET_FORMULAS_STORAGE_KEY);
      const all = raw ? JSON.parse(raw) : {};
      all[fileName] = payload;
      window.localStorage.setItem(
        SelfServiceDatasetService.DATASET_FORMULAS_STORAGE_KEY,
        JSON.stringify(all),
      );
    } catch {
      // Best-effort fallback only.
    }
  }
}
