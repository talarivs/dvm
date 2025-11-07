import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductScoreConfigComponent } from './product-score-config.component';

describe('ProductScoreConfigComponent', () => {
  let component: ProductScoreConfigComponent;
  let fixture: ComponentFixture<ProductScoreConfigComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductScoreConfigComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductScoreConfigComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
