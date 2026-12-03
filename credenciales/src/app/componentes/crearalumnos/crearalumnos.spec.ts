import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AlumnoService } from '../../services/alumno.service';
import { EscuelaService } from '../../services/escuela.service';
import { NivelService } from '../../services/nivel.service';
import { CrearAlumno } from './crearalumnos';

describe('Crearalumnos', () => {
  let component: CrearAlumno;
  let fixture: ComponentFixture<CrearAlumno>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CrearAlumno],
      providers: [
        { provide: AlumnoService, useValue: {} },
        { provide: EscuelaService, useValue: { getAll: () => of([]) } },
        { provide: NivelService, useValue: { getAll: () => of([]) } },
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CrearAlumno);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('rechaza el guardado cuando faltan datos obligatorios', () => {
    component.guardar();

    expect(component.error).toBe('Completa los campos obligatorios.');
  });
});
