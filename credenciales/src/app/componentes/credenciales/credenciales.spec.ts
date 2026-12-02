import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AlumnoService } from '../../services/alumno.service';
import { BitacoraService } from '../../services/bitacora.service';
import { NivelService } from '../../services/nivel.service';
import { Credenciales } from './credenciales';

describe('Credenciales', () => {
  let component: Credenciales;
  let fixture: ComponentFixture<Credenciales>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Credenciales],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
        { provide: AlumnoService, useValue: { getAll: () => of([]) } },
        { provide: NivelService, useValue: { getById: () => of({}) } },
        { provide: BitacoraService, useValue: { create: () => of({}) } },
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Credenciales);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});