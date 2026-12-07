import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Personal } from '../../models/personal.model';
import { PersonalService } from '../../services/personal.service';
import { CredencialPersonal } from './credencial-personal';

describe('CredencialPersonal', () => {
  let componente: CredencialPersonal;
  let fixture: ComponentFixture<CredencialPersonal>;
  const personal: Personal = {
    id_personal: 1,
    clave: 'PF0324',
    num_empleado: '041344',
    nombre: 'RICO POZOS ROXANA',
    cedula_fiscal: 'RIPR710801QZ8',
    tipo_personal: 'Docente',
    puesto: 'Prestador de Servicios Profesionales Docentes',
    especialidad: 'Licenciatura en Derecho',
    departamento: 'Dirección de Licenciaturas',
    sede: 'Xalapa',
    nivel: 'LDE',
    fotografia: 'sin_foto.jpg',
    telefono_emergencia: '1867081',
    activo: true
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CredencialPersonal],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '1' } } } },
        { provide: PersonalService, useValue: { getById: () => of(personal) } },
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CredencialPersonal);
    componente = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('creates and renders the front and back of the credential', () => {
    expect(componente).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('RICO POZOS ROXANA');
    expect(fixture.nativeElement.textContent).toContain('VIGENCIA');
    expect(fixture.nativeElement.textContent).toContain('RIPR-PF0324');
  });
});
