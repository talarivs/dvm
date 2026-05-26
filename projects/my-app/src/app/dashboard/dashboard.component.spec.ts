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
