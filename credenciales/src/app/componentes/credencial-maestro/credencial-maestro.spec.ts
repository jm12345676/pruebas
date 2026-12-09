import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of } from 'rxjs';
import { Personal } from '../../models/personal.model';
import { PersonalService } from '../../services/personal.service';
import { CredencialMaestro } from './credencial-maestro';

describe('CredencialMaestro', () => {
  let component: CredencialMaestro;
  let fixture: ComponentFixture<CredencialMaestro>;

  const maestroMock: Personal = {
    id_personal: 1,
    clave: 'MECA-PF0324',
    num_empleado: 'PF0324',
    nombre: 'MENDOZA CASTILLO ALEJANDRA',
    cedula_fiscal: 'MECA850101ABC',
    tipo_personal: 'Maestro',
    puesto: 'Prestador de Servicios Profesionales Docentes',
    especialidad: 'Docencia',
    departamento: 'Académico',
    sede: 'Campus Xalapa',
    nivel: 'LICENCIATURA',
    fotografia: 'sin_foto.jpg',
    telefono_emergencia: '2281234567',
    activo: true
  };

  let personalServiceMock: { getById: (id: number) => Observable<Personal> };

  beforeEach(async () => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear();
    }

    personalServiceMock = {
      getById: () => of({ ...maestroMock })
    };

    await TestBed.configureTestingModule({
      imports: [CredencialMaestro],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: '1' })
            }
          }
        },
        {
          provide: PersonalService,
          useValue: personalServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CredencialMaestro);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente correctamente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar los datos del maestro y generar el código compuesto', () => {
    expect(component.cargando()).toBe(false);
    expect(component.datosCredencial().nombre).toBe('MENDOZA CASTILLO ALEJANDRA');
    expect(component.datosCredencial().no_empleado).toBe('PF0324');
    expect(component.codigoCompuesto()).toBe('MECA-PF0324');
  });

  it('debe tener el enlace de regresar apuntando a /maestros', () => {
    const enlaceRegresar: HTMLAnchorElement | null =
      fixture.nativeElement.querySelector('.btn-regresar');
    expect(enlaceRegresar).toBeTruthy();
    expect(enlaceRegresar?.getAttribute('href')).toBe('/maestros');
  });

  it('debe actualizar los periodos al aplicar un nuevo año base de vigencia', () => {
    component.generarVigenciasPorAnio('2027');

    expect(component.anioBase()).toBe(2027);
    expect(component.vigencias().bach1).toBe('AGO 2027 - ENE 2028');
    expect(component.vigencias().lic1).toBe('SEP 2027 - DIC 2027');
    expect(component.vigencias().pos2).toBe('MAR 2028 - AGO 2028');
  });

  it('debe bloquear la impresión y mostrar advertencia si el maestro está dado de baja', () => {
    component.maestro.set({ ...maestroMock, activo: false });
    fixture.detectChanges();

    component.imprimirCredencial();

    expect(component.advertenciaBajaVisible()).toBe(true);
  });
});