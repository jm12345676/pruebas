import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { Personal } from '../../models/personal.model';
import { PersonalService } from '../../services/personal.service';
import { ListaPersonal } from './lista-personal';

describe('ListaPersonal', () => {
  let component: ListaPersonal;
  let fixture: ComponentFixture<ListaPersonal>;
  let router: Router;

  const mockPersonal: Personal[] = [
    {
      id_personal: 1,
      clave: 'PER-2026-001',
      num_empleado: '00101',
      nombre: 'ANA LOPEZ',
      cedula_fiscal: 'LOPA850101XXX',
      tipo_personal: 'Administrativo',
      puesto: 'Auxiliar Administrativo',
      especialidad: 'Administración',
      departamento: 'Recursos Humanos',
      sede: 'Xalapa',
      nivel: 'N/A',
      fotografia: 'sin_foto.jpg',
      telefono_emergencia: '2281234567',
      activo: true
    }
  ];

  const personalServiceMock = {
    getAll: () => of(mockPersonal),
    create: () => of(mockPersonal[0]),
    update: () => of(mockPersonal[0]),
    delete: () => of(void 0)
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaPersonal],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: PersonalService, useValue: personalServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ListaPersonal);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('debe crearse y cargar el listado de personal', () => {
    expect(component).toBeTruthy();
    expect(component.filaFiltrada.length).toBe(1);
  });

  it('debe navegar a la credencial de personal', () => {
    let rutaDestino: unknown = null;
    router.navigate = (commands => {
      rutaDestino = commands;
      return Promise.resolve(true);
    }) as Router['navigate'];

    component.verCredencial(mockPersonal[0]);
    expect(rutaDestino).toEqual(['/personal/credencial', 1]);
  });
});