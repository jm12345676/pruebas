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
    tipo_personal: 'Maestro',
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
    expect(fixture.nativeElement.textContent).toContain('PF0324');
    expect(fixture.nativeElement.querySelector('.btn-regresar').getAttribute('href')).toBe('/maestros');
  });

  it('returns a non-teacher credential to the personal page', () => {
    componente.personal.set({ ...personal, tipo_personal: 'Administrativo', puesto: 'Auxiliar Administrativo' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.btn-regresar').getAttribute('href')).toBe('/personal');
  });

  it('renders an empty photo frame without an img tag inside', () => {
    const fotoCaja: HTMLElement | null = fixture.nativeElement.querySelector('.contenedor-foto.foto-vacia');
    expect(fotoCaja).toBeTruthy();
    expect(fotoCaja?.querySelector('img')).toBeNull();
  });

  it('switches orientation between VERTICAL and HORIZONTAL', () => {
    expect(componente.orientacion()).toBe('VERTICAL');
    componente.cambiarOrientacion('HORIZONTAL');
    fixture.detectChanges();
    expect(componente.orientacion()).toBe('HORIZONTAL');
    expect(fixture.nativeElement.querySelector('.credenciales-grid.modo-horizontal')).toBeTruthy();
  });

  it('switches between BARRAS and QR code modes', () => {
    expect(componente.tipoCodigo()).toBe('BARRAS');
    componente.alternarCodigo('QR');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.img-qr-credencial')).toBeTruthy();
  });

  it('updates expiration month and year dynamically', () => {
    expect(componente.vigencia()).toBe('DIC 2027');
    componente.cambiarMesVigencia('jul');
    componente.cambiarAnioVigencia('2028');
    fixture.detectChanges();

    expect(componente.vigencia()).toBe('JUL 2028');
    expect(fixture.nativeElement.querySelector('.vigencia-valor')?.textContent?.trim()).toBe('JUL 2028');
  });
});