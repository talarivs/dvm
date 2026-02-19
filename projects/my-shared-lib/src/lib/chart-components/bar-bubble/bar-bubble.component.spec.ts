import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BarBubbleComponent } from './bar-bubble.component';

describe('BarBubbleComponent', () => {
  let component: BarBubbleComponent;
  let fixture: ComponentFixture<BarBubbleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BarBubbleComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BarBubbleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
