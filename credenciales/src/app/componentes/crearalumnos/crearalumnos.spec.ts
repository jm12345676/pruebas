import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { CreateAlumno } from '../../models/alumno';
import { AlumnoService } from '../../services/alumno.service';
import { EscuelaService } from '../../services/escuela.service';
import { NivelService } from '../../services/nivel.service';
import { CrearAlumno } from './crearalumnos';

describe('Crearalumnos', () => {
  let component: CrearAlumno;
  let fixture: ComponentFixture<CrearAlumno>;
  let createSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    createSpy = vi.fn().mockReturnValue(NEVER);

    await TestBed.configureTestingModule({
      imports: [CrearAlumno],
      providers: [
        { provide: AlumnoService, useValue: { create: createSpy } },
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

  it('envía el nombre de archivo truncado y mantiene la vista previa Base64 local', async () => {
    component.nuevo = {
      fotografia: '',
      nombre: 'Ana',
      apellido_paterno: 'Prueba',
      apellido_materno: 'QA',
      matricula: 'QA-1',
      numero_emergencia: '5550000000',
      id_escuela: 1,
      id_nivel: 1
    };
    const file = new File(['image'], `${'a'.repeat(60)}.png`, { type: 'image/png' });
    const input = document.createElement('input');
    input.type = 'file';
    Object.defineProperty(input, 'files', { value: [file] });

    component.seleccionarFoto({ target: input } as unknown as Event);
    await vi.waitFor(() => {
      expect(component.fotoVistaPrevia()).toMatch(/^data:image\/png;base64,/);
    });
    component.guardar();

    const payload = createSpy.mock.calls[0][0] as CreateAlumno;
    expect(payload.fotografia).toBe(file.name.slice(0, 50));
    expect(payload.fotografia).not.toMatch(/^data:/);
  });

  it('envía sin_foto.jpg cuando no se selecciona una imagen', () => {
    component.nuevo = {
      fotografia: '',
      nombre: 'Ana',
      apellido_paterno: 'Prueba',
      apellido_materno: 'QA',
      matricula: 'QA-1',
      numero_emergencia: '5550000000',
      id_escuela: 1,
      id_nivel: 1
    };

    component.guardar();

    const payload = createSpy.mock.calls[0][0] as CreateAlumno;
    expect(payload.fotografia).toBe('sin_foto.jpg');
  });

  it('muestra el modal cuando el servidor informa matrícula duplicada', () => {
    component.nuevo = {
      fotografia: '',
      nombre: 'Ana',
      apellido_paterno: 'Prueba',
      apellido_materno: 'QA',
      matricula: 'QA-1',
      numero_emergencia: '5550000000',
      id_escuela: 1,
      id_nivel: 1
    };
    createSpy.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409,
      error: { message: 'Esta matricula ya existe' }
    })));

    component.guardar();

    expect(component.modalMatriculaDuplicada).toBe(true);
    expect(component.error).toBe('');
  });
});
