import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Personal } from '../../models/personal.model';
import { PersonalService } from '../../services/personal.service';
import { ListaMaestros } from './lista-maestros';

const registros: Personal[] = [
  {
    id_personal: 1,
    clave: 'MA0324',
    num_empleado: '041345',
    nombre: 'MAESTRO DE PRUEBA',
    cedula_fiscal: 'RFC123',
    tipo_personal: 'Maestro',
    puesto: 'Catedrático',
    especialidad: 'Matemáticas',
    departamento: 'Académico',
    sede: 'Xalapa',
    nivel: 'N/A',
    fotografia: 'sin_foto.jpg',
    telefono_emergencia: '2280000000',
    activo: true
  },
  {
    id_personal: 2,
    clave: 'AD0324',
    num_empleado: '041346',
    nombre: 'PERSONAL DE PRUEBA',
    cedula_fiscal: 'RFC456',
    tipo_personal: 'Administrativo',
    puesto: 'Auxiliar Administrativo',
    especialidad: 'Administración',
    departamento: 'Administración',
    sede: 'Xalapa',
    nivel: 'N/A',
    fotografia: 'sin_foto.jpg',
    telefono_emergencia: '2280000001',
    activo: true
  }
];

describe('ListaMaestros', () => {
  let fixture: ComponentFixture<ListaMaestros>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaMaestros],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { data: of({ modo: 'personal' }) } },
        { provide: PersonalService, useValue: { getAll: () => of(registros) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ListaMaestros);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('presenta la vista independiente de maestros y filtra los demás roles', () => {
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Gestión de maestros');
    expect(texto).toContain('MAESTRO DE PRUEBA');
    expect(texto).not.toContain('PERSONAL DE PRUEBA');
    expect(fixture.nativeElement.querySelector('.tabla-simple.vidrio .tabla')).toBeTruthy();
  });
});
