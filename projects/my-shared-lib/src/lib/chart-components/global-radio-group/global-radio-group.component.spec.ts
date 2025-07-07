import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GlobalRadioGroupComponent } from './global-radio-group.component';

describe('GlobalRadioGroupComponent', () => {
  let component: GlobalRadioGroupComponent;
  let fixture: ComponentFixture<GlobalRadioGroupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GlobalRadioGroupComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GlobalRadioGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
