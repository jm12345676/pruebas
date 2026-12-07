import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CreatePersonal, Personal } from '../models/personal.model';
import { environment } from '../../environments/environment';
import { PersonalService } from './personal.service';

describe('PersonalService', () => {
  let service: PersonalService;
  let http: HttpTestingController;

  const cambios: CreatePersonal = {
    clave: 'MST0001',
    num_empleado: '000001',
    nombre: 'MAESTRO DE PRUEBA',
    cedula_fiscal: 'XAXX010101000',
    tipo_personal: 'Maestro',
    puesto: 'Docente',
    especialidad: 'Matemáticas',
    departamento: 'Académico',
    sede: 'Xalapa',
    nivel: 'LDE',
    fotografia: 'sin_foto.jpg',
    telefono_emergencia: '2280000000',
    activo: true
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PersonalService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(PersonalService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends the id in the PUT body and returns the payload when the API responds 204', () => {
    let resultado: Personal | undefined;

    service.update(7, cambios).subscribe(personal => resultado = personal);

    const request = http.expectOne(`${environment.apiUrl}/Personal/7`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ ...cambios, id_personal: 7 });
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(resultado).toEqual({ ...cambios, id_personal: 7 });
  });

  it('surfaces ASP.NET validation messages as an Error', () => {
    let errorRecibido: unknown;

    service.update(7, cambios).subscribe({ error: error => errorRecibido = error });

    http.expectOne(`${environment.apiUrl}/Personal/7`).flush({
      title: 'One or more validation errors occurred.',
      errors: { clave: ['La clave ya existe.'] }
    }, { status: 400, statusText: 'Bad Request' });

    expect(errorRecibido).toBeInstanceOf(Error);
    expect(errorRecibido instanceof Error ? errorRecibido.message : '').toBe('clave: La clave ya existe.');
  });

  it('returns a readable Error when the backend cannot be reached', () => {
    let errorRecibido: unknown;

    service.getAll().subscribe({ error: error => errorRecibido = error });

    http.expectOne(`${environment.apiUrl}/Personal`).error(new ProgressEvent('error'));

    expect(errorRecibido).toBeInstanceOf(Error);
    expect(errorRecibido instanceof Error ? errorRecibido.message : '').toContain('Sin conexión con el servidor.');
  });
});
