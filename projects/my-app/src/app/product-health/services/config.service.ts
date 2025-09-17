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

  getChartRowData(segment: string[]) {
    const payload = {
      functionName: 'ProductMetrics',
      version: '1.0',
      requestData: {
        filter: {
          entity: 'product_header',
          attributeNames: [
            'product_id',
            'segment_code',
            'market_segment',
            'product_details',
          ],
          filterName: '',
          orderBy: {},
          where: [
            {
              attributeName: 'market_segment',
              operator: '=',
              attributeValue: segment,
              scope: '',
            },
          ],
          join: {},
        },
      },
    };
    return this.http.post(`${this.apiUrl}/api/v1/phm`, payload);
  }

  deleteRow(row: any) {
    const deleteData = {
      stateVariable: {
        workflowId: 252,
        transactionStateStore: {},
      },
      requestData: {
        Survey: [
          {
            product_id: row.product,
            email: row.email,
          },
        ],
      },
      responseData: {},
      entity: 'phi',
      batchId: '3e2b4f5d-8a1b-49e5-935a-76d9f9cfa2d4',
      workflowId: 'a6721d71-18fb-4b88-b97b-2337c5438799',
      endpoints: {
        phi: [
          {
            version: '1.0',
            functionName: 'SurveyDeleteRequest',
          },
        ],
      },
      communicationType: 'rest',
      version: '1.0',
    };
    return this.http.post(`${this.apiUrl}/platform/api/v1/tml`, deleteData);
  }
  readApi(marketSeg: any, engine: any) {
    const readData = {
      stateVariable: {
        workflowId: 252,
        transactionStateStore: {},
      },
      requestData: {
        product_id: engine + ' ' + marketSeg,
      },
      responseData: {},
      entity: 'phi',
      batchId: '3e2b4f5d-8a1b-49e5-935a-76d9f9cfa2d4',
      workflowId: 'a6721d71-18fb-4b88-b97b-2337c5438799',
      endpoints: {
        phi: [
          {
            version: '1.0',
            functionName: 'SurveyReadResponse',
          },
        ],
      },
      communicationType: 'rest',
      version: '1.0',
    };
    return this.http.post(`${this.apiUrl}/platform/api/v1/tml`, readData);
  }
  saveApi(payload: any) {
    const finalPayload = {
      stateVariable: {
        workflowId: 252,
        transactionStateStore: {},
      },
      requestData: {
        Survey: payload,
      },
      responseData: {},
      entity: 'phi',
      batchId: crypto.randomUUID(),
      workflowId: crypto.randomUUID(),
      endpoints: {
        phi: [
          {
            version: '1.0',
            functionName: 'SurveyInsertUpdateRequest',
          },
        ],
      },
      communicationType: 'rest',
      version: '1.0',
    };
    return this.http.post(`${this.apiUrl}/platform/api/v1/tml`, finalPayload);
  }
}
