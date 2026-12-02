import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { NivelService } from '../../services/nivel.service';
import { Niveles } from './niveles';

describe('Niveles', () => {
  let component: Niveles;
  let fixture: ComponentFixture<Niveles>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Niveles],
      providers: [{
        provide: NivelService,
        useValue: { getAll: () => of([]) }
      }, provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Niveles);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
