import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent]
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
});
