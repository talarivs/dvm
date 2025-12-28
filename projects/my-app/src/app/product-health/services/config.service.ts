import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ConfigService {
  constructor(private http: HttpClient) { }
  apiUrl = environment.apiUrl;
  getDef() {
    return this.http.get('assets/charts-config/definitions.json');
  }



  getChartRowData(segment: string[], platform: string[]) {
    const payload = {
      "requestData": {
        "filter": {
          "final_em": [
            platform
          ],
          "cleaned_vertical": [
            segment
          ]
        }
      },
      "responseList": [],
      "entity": "phi",
      "batchId": "test",
      "workflowId": "ABC-123",
      "endpoints": [
        {
          "functionName": "ProductMetricsBubble",
          "version": "1.0"
        }
      ],
      "communicationType": "rest",
      "version": "1.0"
    }
    return this.http.post(`${this.apiUrl}/spriced/platform`, payload);
  }

  deleteRow(row: any) {
    const deleteData =
    {
      "requestData": {
        "Survey": [
          {
            "product_id": row.product,
            "email": row.email
          }
        ]
      },
      "responseList": [],
      "entity": "phi",
      "workflowId": "ABC-123",
      "endpoints": [
        {
          "functionName": "SurveyDeleteRequest",
          "version": "1.0"
        }
      ],
      "communicationType": "rest",
      "version": "1.0"
    }

    return this.http.post(`${this.apiUrl}/spriced/platform`, deleteData);
  }
  readApi(marketSeg: any, engine: any) {
    const readData = {
      "requestData": {
        "filter": {
          "product_id": engine + ' ' + marketSeg,
        }
      },
      "responseList": [],
      "entity": "phi",
      "workflowId": "ABC-123",
      "endpoints": [
        {
          "functionName": "SurveyReadResponse",
          "version": "1.0"
        }
      ],
      "communicationType": "rest",
      "version": "1.0"
    }

    return this.http.post(`${this.apiUrl}/spriced/platform`, readData);
  }
  saveApi(payload: any) {
    const finalPayload = {
      "requestData": {
        "Survey": payload
      },
      "responseList": [],
      "entity": "phi",
      "workflowId": "ABC-123",
      "endpoints": [
        {
          "functionName": "SurveyInsertUpdateRequest",
          "version": "1.0"
        }
      ],
      "communicationType": "rest",
      "version": "1.0"
    }
    return this.http.post(`${this.apiUrl}/spriced/platform`, finalPayload);
  }

  uploadexcel(
    file: File,
    uploadUrl: string,
    projectCategory: string,
    email: string
  ) {
    console.log('appConfigService.uploadexcel called with:', { file, uploadUrl, projectCategory, email });
    const formData = new FormData();
    formData.append('file', file);
    formData.append('entity_name', projectCategory);
    formData.append('user_id', email);

    const isAbsoluteUrl = uploadUrl.startsWith('http://') || uploadUrl.startsWith('https://');
    const finalUrl = isAbsoluteUrl ? uploadUrl : `${this.apiUrl}/${uploadUrl}`;

    console.log('Final upload URL:', finalUrl);

    return this.http.post(finalUrl, formData, {
      headers: new HttpHeaders({ 'Skip-ContentType-Interceptor': 'true' })
    });
  }
}
