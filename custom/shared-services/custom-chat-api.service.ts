import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, timestamp } from 'rxjs';
import { KeycloakService } from 'keycloak-angular';
import { ChatApiService } from '../../libs/shared/libraries/generic-shared-library/src/lib/shared-services/chat-api.service';

@Injectable({
  providedIn: 'root',
})
export class CustomChatApiService extends ChatApiService {
  constructor(
    protected override http: HttpClient,
    protected override keycloakService: KeycloakService,
  ) {
    super(http, keycloakService);
  }

  /**
   * Overrides sendMessage to provide custom behavior.
   * Implements simpler HTTP POST logic.
   */
  override async sendMessage(
    message: string,
    tableData?: any[],
    jsonData?: any,
    apiUrl?: string,
  ): Promise<Observable<any>> {
    const isLoggedIn = await this.keycloakService.isLoggedIn();
    let userId = 'anonymous';

    if (isLoggedIn) {
      const keycloakInstance = this.keycloakService.getKeycloakInstance();
      userId = keycloakInstance.tokenParsed?.['sub'] || 'anonymous';
    }

    // Custom Payload Structure (inherit from base and extend)
    const requestPayload = this.getRequestPayload(
      userId,
      this._sessionId,
      message
    );

    // Add custom fields
    requestPayload['timestamp'] = new Date().toISOString();

    // Base URL Construction
    const baseUrl = this.getBaseUrl(apiUrl);

    // Call API using simple POST
    return this.http.post<any>(baseUrl, requestPayload);
  }
}
