import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DailyProtocolsComponent } from './daily-protocols.component';

describe('DailyProtocolsComponent', () => {
  let component: DailyProtocolsComponent;
  let fixture: ComponentFixture<DailyProtocolsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DailyProtocolsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DailyProtocolsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
