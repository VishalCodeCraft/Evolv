import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EvolutionCoreComponent } from './evolution-core.component';

describe('EvolutionCoreComponent', () => {
  let component: EvolutionCoreComponent;
  let fixture: ComponentFixture<EvolutionCoreComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EvolutionCoreComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EvolutionCoreComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
