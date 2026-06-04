import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { KeycloakService } from 'keycloak-angular';

import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let keycloakServiceMock: Pick<KeycloakService, 'getKeycloakInstance'>;

  const sampleLayout = {
    lg: [
      {
        id: 'widget-1',
        x: 0,
        y: 0,
        w: 6,
        h: 5,
        minW: 2,
        maxW: 12,
        minH: 2,
        maxH: 16,
        locked: false,
      },
    ],
  };

  beforeEach(async () => {
    keycloakServiceMock = {
      getKeycloakInstance: () => ({
        subject: 'user-123',
        tokenParsed: {
          sub: 'user-123',
          email: 'sid@gmail.com',
          preferred_username: 'layout.user',
          realm_access: {
            roles: ['admin'],
          },
        },
      } as any),
    };

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        { provide: KeycloakService, useValue: keycloakServiceMock },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    component.configFileName = 'all-chart-1.json';
    component.sourceKey = 'all-chart-1.json';
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should default dashboard name position to below', () => {
    component.configurations = { 'dashboard-name': 'Example Dashboard' };

    expect(component.dashboardNamePosition).toBe('below');
    expect(component.showDashboardNameOnScreen).toBeTrue();
    expect(component.showDashboardNameInNavbar).toBeFalse();
  });

  it('should move the dashboard name to the navbar when configured top', () => {
    component.configurations = {
      'dashboard-name': 'Example Dashboard',
      dashboardNamePosition: 'top',
    };

    expect(component.dashboardNamePosition).toBe('top');
    expect(component.showDashboardNameOnScreen).toBeFalse();
    expect(component.showDashboardNameInNavbar).toBeTrue();
  });

  it('should send the saved layout snapshot in requestData when layout persistence api is configured', () => {
    const getConfigSpy = spyOn(component.configService, 'getConfig').and.returnValue(of({}));

    component.configurations = {
      layoutPersistence: {
        apiUrl: '/layout/save',
        requestData: {
          dashboardId: 'sales-dashboard',
        },
      },
    };
    component.layouts = sampleLayout;

    (component as any).writePersisted('USER');

    expect(getConfigSpy).toHaveBeenCalled();

    const [url, data, filters, method] = getConfigSpy.calls.mostRecent().args;
    expect(url).toBe('/layout/save');
    expect(method).toBe('post');
    expect(data.defaultRequestData).toEqual({
      dashboardId: 'sales-dashboard',
      scopeType: 'USER',
      scopeId: 'user-123',
      userId: 'user-123',
      username: 'layout.user',
      roleIds: ['admin'],
    });
    expect(filters.requestParams.layout).toEqual({
      version: 1,
      layouts: component.layouts,
    });
  });

  it('should save the default layout with global scope and without a local override', () => {
    const getConfigSpy = spyOn(component.configService, 'getConfig').and.returnValue(of({}));
    const localStorageSpy = spyOn(window.localStorage, 'setItem');

    component.configurations = {
      layoutPersistence: {
        apiUrl: '/layout/save',
        requestData: {
          dashboardId: 'sales-dashboard',
        },
      },
    };
    component.layouts = sampleLayout;

    (component as any).writePersisted('GLOBAL');

    const [, data] = getConfigSpy.calls.mostRecent().args;
    expect(data.defaultRequestData).toEqual({
      dashboardId: 'sales-dashboard',
      scopeType: 'GLOBAL',
      scopeId: 'GLOBAL',
      userId: 'user-123',
      username: 'layout.user',
      roleIds: ['admin'],
    });
    expect(localStorageSpy).not.toHaveBeenCalled();
  });

  it('should apply only the persisted layout row that matches the configured dashboard_id', () => {
    const matchingLayout = {
      lg: [
        {
          id: 'widget-1',
          x: 2,
          y: 3,
          w: 8,
          h: 4,
          minW: 2,
          maxW: 12,
          minH: 2,
          maxH: 16,
          locked: false,
        },
      ],
    };
    const getConfigSpy = spyOn(component.configService, 'getConfig').and.returnValue(
      of([
        {
          uuid: 'other-dashboard-uuid',
          email_id: 'sid@gmail.com',
          dashboard_id: 'all-chart-2.json',
          role: 'User',
          layout_json: {
            layouts: sampleLayout,
          },
        },
        {
          uuid: 'matching-dashboard-uuid',
          email_id: 'sid@gmail.com',
          dashboard_id: 'all-chart-1.json',
          role: 'User',
          layout_json: {
            layouts: matchingLayout,
          },
        },
      ]),
    );
    let layouts: any = null;

    (component as any).loadPersistedLayouts({
      layoutPersistence: {
        emailOwnerMode: true,
        dashboard_id: 'all-chart-1.json',
        adminEmails: ['kasthuri.siddartha@simadvisorytech.com'],
        fallbackAdminEmails: ['kasthuri.siddartha@simadvisorytech.com'],
        load: {
          apiUrl: 'http://localhost:8085/spriced/platform/dashboard_layouts/dynamic_filter',
          method: 'post',
          skipDefaultPayload: true,
          includeRequestContext: false,
          customPayload: {},
          responsePath: 'layout_json',
        },
      },
    }).subscribe((value: Record<string, unknown> | null) => {
      layouts = value;
    });

    expect(getConfigSpy.calls.count()).toBe(1);
    expect(getConfigSpy.calls.argsFor(0)[1].customPayload).toEqual({
      email_id: ['sid@gmail.com'],
      dashboard_id: ['all-chart-1.json'],
    });
    expect(layouts).toEqual(matchingLayout);
    expect((component as any).persistedLayoutRecord).toEqual(jasmine.objectContaining({
      emailId: 'sid@gmail.com',
      uuid: 'matching-dashboard-uuid',
      role: 'User',
      isFallback: false,
    }));
  });

  it('should fall back to configured admin emails when the user has no saved layout', () => {
    const getConfigSpy = spyOn(component.configService, 'getConfig').and.returnValues(
      of([]),
      of([
        {
          uuid: 'admin-layout-uuid',
          email_id: 'kasthuri.siddartha@simadvisorytech.com',
          dashboard_id: 'all-chart-1.json',
          role: 'Admin',
          layout_json: {
            layouts: sampleLayout,
          },
        },
      ]),
    );
    let layouts: any = null;

    (component as any).loadPersistedLayouts({
      layoutPersistence: {
        emailOwnerMode: true,
        dashboard_id: 'all-chart-1.json',
        adminEmails: ['kasthuri.siddartha@simadvisorytech.com'],
        fallbackAdminEmails: ['kasthuri.siddartha@simadvisorytech.com'],
        load: {
          apiUrl: 'http://localhost:8085/spriced/platform/dashboard_layouts/dynamic_filter',
          method: 'post',
          skipDefaultPayload: true,
          includeRequestContext: false,
          customPayload: {},
          responsePath: 'layout_json',
        },
      },
    }).subscribe((value: Record<string, unknown> | null) => {
      layouts = value;
    });

    expect(getConfigSpy.calls.count()).toBe(2);
    expect(getConfigSpy.calls.argsFor(0)[1].customPayload).toEqual({
      email_id: ['sid@gmail.com'],
      dashboard_id: ['all-chart-1.json'],
    });
    expect(getConfigSpy.calls.argsFor(1)[1].customPayload).toEqual({
      email_id: ['kasthuri.siddartha@simadvisorytech.com'],
      dashboard_id: ['all-chart-1.json'],
    });
    expect(layouts).toEqual(sampleLayout);
    expect((component as any).persistedLayoutRecord).toEqual(jasmine.objectContaining({
      emailId: 'kasthuri.siddartha@simadvisorytech.com',
      uuid: 'admin-layout-uuid',
      role: 'Admin',
      isFallback: true,
    }));
  });

  it('should update the current user layout with uuid when a user record is already loaded', () => {
    const getConfigSpy = spyOn(component.configService, 'getConfig').and.returnValue(of({}));

    component.configurations = {
      layoutPersistence: {
        emailOwnerMode: true,
        dashboard_id: 'all-chart-1.json',
        adminEmails: ['kasthuri.siddartha@simadvisorytech.com'],
        save: {
          apiUrl: 'http://localhost:8085/spriced/platform',
          method: 'post',
          layoutKey: 'layout_json',
          skipDefaultPayload: true,
          includeRequestContext: false,
          customPayload: {
            responseList: [],
            entity: 'dashboard_layouts',
            batchId: 'test',
            workflowId: 'ABC-123',
            endpoints: [],
            version: '1.0',
          },
        },
      },
    };
    component.layouts = sampleLayout;
    (component as any).persistedLayoutRecord = {
      emailId: 'sid@gmail.com',
      uuid: '2e384f87-e58c-4be3-a0f0-f9cee982a791',
      role: 'User',
      sourceEmail: 'sid@gmail.com',
      isFallback: false,
      raw: {},
    };

    (component as any).writePersisted('USER');

    const [url, data, filters, method] = getConfigSpy.calls.mostRecent().args;
    expect(url).toBe('http://localhost:8085/spriced/platform');
    expect(method).toBe('post');
    expect(data.customPayload).toEqual({
      requestData: {
        dashboard_id: 'all-chart-1.json',
        email_id: 'sid@gmail.com',
        role: 'User',
        operation: 'update',
        uuid: '2e384f87-e58c-4be3-a0f0-f9cee982a791',
      },
      responseList: [],
      entity: 'dashboard_layouts',
      batchId: 'test',
      workflowId: 'ABC-123',
      endpoints: [],
      version: '1.0',
    });
    expect(filters.requestParams.layout_json).toEqual({
      version: 1,
      layouts: component.layouts,
    });
  });

  it('should insert a new user layout when only an admin fallback layout was loaded', () => {
    const getConfigSpy = spyOn(component.configService, 'getConfig').and.returnValue(of({}));

    component.configurations = {
      layoutPersistence: {
        emailOwnerMode: true,
        dashboard_id: 'all-chart-1.json',
        adminEmails: ['kasthuri.siddartha@simadvisorytech.com'],
        save: {
          apiUrl: 'http://localhost:8085/spriced/platform',
          method: 'post',
          layoutKey: 'layout_json',
          skipDefaultPayload: true,
          includeRequestContext: false,
          customPayload: {
            responseList: [],
            entity: 'dashboard_layouts',
            batchId: 'test',
            workflowId: 'ABC-123',
            endpoints: [],
            version: '1.0',
          },
        },
      },
    };
    component.layouts = sampleLayout;
    (component as any).persistedLayoutRecord = {
      emailId: 'kasthuri.siddartha@simadvisorytech.com',
      uuid: 'admin-layout-uuid',
      role: 'Admin',
      sourceEmail: 'kasthuri.siddartha@simadvisorytech.com',
      isFallback: true,
      raw: {},
    };

    (component as any).writePersisted('USER');

    const [, data] = getConfigSpy.calls.mostRecent().args;
    expect(data.customPayload).toEqual({
      requestData: {
        dashboard_id: 'all-chart-1.json',
        email_id: 'sid@gmail.com',
        role: 'User',
        operation: 'insert',
      },
      responseList: [],
      entity: 'dashboard_layouts',
      batchId: 'test',
      workflowId: 'ABC-123',
      endpoints: [],
      version: '1.0',
    });
  });

  it('should not send insert when an existing user layout is missing uuid', () => {
    const getConfigSpy = spyOn(component.configService, 'getConfig').and.returnValue(of({}));

    component.configurations = {
      layoutPersistence: {
        emailOwnerMode: true,
        dashboard_id: 'all-chart-1.json',
        adminEmails: ['kasthuri.siddartha@simadvisorytech.com'],
        save: {
          apiUrl: 'http://localhost:8085/spriced/platform',
          method: 'post',
          layoutKey: 'layout_json',
          skipDefaultPayload: true,
          includeRequestContext: false,
          customPayload: {
            responseList: [],
            entity: 'dashboard_layouts',
            batchId: 'test',
            workflowId: 'ABC-123',
            endpoints: [],
            version: '1.0',
          },
        },
      },
    };
    component.layouts = sampleLayout;
    (component as any).persistedLayoutRecord = {
      emailId: 'sid@gmail.com',
      uuid: null,
      role: 'User',
      sourceEmail: 'sid@gmail.com',
      isFallback: false,
      raw: {},
    };
    const consoleErrorSpy = spyOn(console, 'error');

    (component as any).writePersisted('USER');

    expect(getConfigSpy).not.toHaveBeenCalled();
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Cannot update dashboard layout: existing user layout was found but uuid is missing.'
    );
  });

  it('should extract persisted layouts from a nested api response path', () => {
    const layouts = (component as any).extractPersistedLayouts(
      {
        responseList: [
          {
            data: [
              {
                savedState: {
                  layouts: {
                    lg: [
                      {
                        id: 'widget-1',
                        x: 1,
                        y: 2,
                        w: 7,
                        h: 4,
                        minW: 2,
                        maxW: 12,
                        minH: 2,
                        maxH: 16,
                        locked: false,
                      },
                    ],
                  },
                },
              },
            ],
          },
        ],
      },
      'responseList.0.data.0.savedState',
    );

    expect(layouts).toEqual({
      lg: [
        {
          id: 'widget-1',
          x: 1,
          y: 2,
          w: 7,
          h: 4,
          minW: 2,
          maxW: 12,
          minH: 2,
          maxH: 16,
          locked: false,
        },
      ],
    });
  });
});
