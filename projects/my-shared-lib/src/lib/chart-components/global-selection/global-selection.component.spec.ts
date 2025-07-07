import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GlobalSelectionComponent } from './global-selection.component';

describe('GlobalSelectionComponent', () => {
  let component: GlobalSelectionComponent;
  let fixture: ComponentFixture<GlobalSelectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GlobalSelectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GlobalSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
