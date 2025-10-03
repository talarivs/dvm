// src/app/shared/services/platform.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PlatformService {
   private apiUrl = 'http://localhost:8880/spriced/platform/dvm/DVM-MAP';

  constructor(private http: HttpClient) {}

  getDvmMap(projectId: string, workflowAppId: string): Observable<any> {
    const body = {
      project_id: projectId,
      dvm_workflow_app_id: workflowAppId
    };
    return this.http.post<any>(this.apiUrl, body);
  }
}
