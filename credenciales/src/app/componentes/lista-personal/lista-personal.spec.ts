import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Personal } from '../../models/personal.model';
import { PersonalService } from '../../services/personal.service';
import { ListaPersonal } from './lista-personal';

describe('ListaPersonal', () => {
  let componente: ListaPersonal;
  let fixture: ComponentFixture<ListaPersonal>;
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
    nivel: 'N/A',
    fotografia: 'sin_foto.jpg',
    telefono_emergencia: '1867081',
    activo: true
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaPersonal],
      providers: [
        { provide: PersonalService, useValue: { getAll: () => of([personal]) } },
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ListaPersonal);
    componente = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('creates and displays the personal list', () => {
    expect(componente).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('RICO POZOS ROXANA');
  });
});