import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NeuralInsightsComponent } from './neural-insights.component';

describe('NeuralInsightsComponent', () => {
  let component: NeuralInsightsComponent;
  let fixture: ComponentFixture<NeuralInsightsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NeuralInsightsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NeuralInsightsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
