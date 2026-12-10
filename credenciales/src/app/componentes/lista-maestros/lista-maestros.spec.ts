import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { Maestro } from '../../models/maestro.model';
import { MaestroService } from '../../services/maestro.servicce';
import { ListaMaestros } from './lista-maestros';

describe('ListaMaestros', () => {
  let component: ListaMaestros;
  let fixture: ComponentFixture<ListaMaestros>;
  let router: Router;

  const mockMaestros: Maestro[] = [
    {
      id_maestro: 10,
      clave: 'DOC-2026-010',
      num_empleado: '00254',
      nombre: 'CARLOS MENDOZA RUIZ',
      cedula_fiscal: 'MERC800512XXX',
      puesto: 'Catedrático',
      especialidad: 'Ingeniería en Sistemas',
      departamento: 'Licenciaturas',
      sede: 'Xalapa',
      nivel: 'POSGRADO',
      fotografia: 'sin_foto.jpg',
      telefono_emergencia: '2289876543',
      activo: true
    }
  ];

  const maestrosServiceMock = {
    getAll: () => of(mockMaestros),
    create: () => of(mockMaestros[0]),
    update: () => of(mockMaestros[0]),
    delete: () => of(void 0)
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaMaestros],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: MaestroService, useValue: maestrosServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ListaMaestros);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('debe crearse y cargar el listado de maestros', () => {
    expect(component).toBeTruthy();
    expect(component.filaFiltrada.length).toBe(1);
  });

  it('debe navegar a la credencial de maestros', () => {
    let rutaDestino: unknown = null;
    router.navigate = (commands => {
      rutaDestino = commands;
      return Promise.resolve(true);
    }) as Router['navigate'];

    component.verCredencial(mockMaestros[0]);
    expect(rutaDestino).toEqual(['/maestros/credencial', 10]);
  });
});