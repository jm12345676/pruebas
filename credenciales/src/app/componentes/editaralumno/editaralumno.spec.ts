import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { NEVER, of } from 'rxjs';
import { vi } from 'vitest';
import { CreateAlumno } from '../../models/alumno';
import { AlumnoService } from '../../services/alumno.service';
import { EscuelaService } from '../../services/escuela.service';
import { NivelService } from '../../services/nivel.service';
import { EditarAlumno } from './editaralumno';

describe('Editaralumno', () => {
  let component: EditarAlumno;
  let fixture: ComponentFixture<EditarAlumno>;
  let updateSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    updateSpy = vi.fn().mockReturnValue(NEVER);

    await TestBed.configureTestingModule({
      imports: [EditarAlumno],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
        { provide: AlumnoService, useValue: { getAll: () => of([]), update: updateSpy } },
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

  it('envía el nombre de archivo truncado en lugar del Base64', async () => {
    component.alumnoId = 7;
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
    const file = new File(['image'], `${'b'.repeat(60)}.jpg`, { type: 'image/jpeg' });
    const input = document.createElement('input');
    input.type = 'file';
    Object.defineProperty(input, 'files', { value: [file] });

    component.seleccionarFoto({ target: input } as unknown as Event);
    await vi.waitFor(() => {
      expect(component.fotoVistaPrevia()).toMatch(/^data:image\/jpeg;base64,/);
    });
    component.guardar();

    const payload = updateSpy.mock.calls[0][1] as CreateAlumno;
    expect(payload.fotografia).toBe(file.name.slice(0, 50));
    expect(payload.fotografia).not.toMatch(/^data:/);
  });

  it('envía sin_foto.jpg cuando no se selecciona una imagen', () => {
    component.alumnoId = 7;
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

    const payload = updateSpy.mock.calls[0][1] as CreateAlumno;
    expect(payload.fotografia).toBe('sin_foto.jpg');
  });
});
