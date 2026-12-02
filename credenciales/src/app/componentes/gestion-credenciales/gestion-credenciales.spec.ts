import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AlumnoService } from '../../services/alumno.service';
import { GestionCredenciales } from './gestion-credenciales';

describe('GestionCredenciales', () => {
  let component: GestionCredenciales;
  let fixture: ComponentFixture<GestionCredenciales>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionCredenciales],
      providers: [{
        provide: AlumnoService,
        useValue: { getAll: () => of([]) }
      }, provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(GestionCredenciales);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
