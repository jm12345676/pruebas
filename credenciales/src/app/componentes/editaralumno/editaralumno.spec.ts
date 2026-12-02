import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AlumnoService } from '../../services/alumno.service';
import { EscuelaService } from '../../services/escuela.service';
import { NivelService } from '../../services/nivel.service';
import { EditarAlumno } from './editaralumno';

describe('Editaralumno', () => {
  let component: EditarAlumno;
  let fixture: ComponentFixture<EditarAlumno>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditarAlumno],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
        { provide: AlumnoService, useValue: { getAll: () => of([]) } },
        { provide: EscuelaService, useValue: { getAll: () => of([]) } },
        { provide: NivelService, useValue: { getAll: () => of([]) } },
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(EditarAlumno);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
