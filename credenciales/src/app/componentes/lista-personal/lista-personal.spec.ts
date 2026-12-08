import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Personal } from '../../models/personal.model';
import { PersonalService } from '../../services/personal.service';
import { ListaPersonal } from './lista-personal';

const personal: Personal = {
  id_personal: 1,
  clave: 'PF0324',
  num_empleado: '041344',
  nombre: 'RICO POZOS ROXANA',
  cedula_fiscal: 'RIPR710801QZ8',
  tipo_personal: 'Administrativo',
  puesto: 'Auxiliar Administrativo',
  especialidad: 'Administración',
  departamento: 'Administración',
  sede: 'Xalapa',
  nivel: 'N/A',
  fotografia: 'sin_foto.jpg',
  telefono_emergencia: '1867081',
  activo: true
};

const maestro: Personal = {
  ...personal,
  id_personal: 2,
  clave: 'MA0324',
  num_empleado: '041345',
  nombre: 'DOCENTE DE PRUEBA',
  tipo_personal: 'Maestro',
  puesto: 'Catedrático',
  especialidad: 'Matemáticas'
};

describe('ListaPersonal', () => {
  let componente: ListaPersonal;
  let fixture: ComponentFixture<ListaPersonal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaPersonal],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { data: of({ modo: 'personal' }) } },
        { provide: PersonalService, useValue: { getAll: () => of([personal, maestro]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ListaPersonal);
    componente = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('muestra solo personal no docente y usa Administrativo por defecto', () => {
    expect(componente).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('RICO POZOS ROXANA');
    expect(fixture.nativeElement.textContent).not.toContain('DOCENTE DE PRUEBA');
    expect(componente.esModoMaestros()).toBe(false);
    expect(fixture.nativeElement.querySelector('.tabla-simple.vidrio .tabla')).toBeTruthy();
    const encabezados = Array.from(
      fixture.nativeElement.querySelectorAll('thead th') as NodeListOf<HTMLTableCellElement>
    ).map(encabezado => encabezado.textContent?.trim());
    expect(encabezados).toEqual(['Clave', 'Nombre', 'Puesto', 'Imprimir']);
    expect(fixture.nativeElement.querySelector('.grupo-pills')).toBeNull();
    expect(fixture.nativeElement.querySelector('.filtro-puesto-inline')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('tbody .acciones-fila .btn-icono').length).toBe(2);
    expect(fixture.nativeElement.querySelector('tbody .btn-estatus.baja')).toBeTruthy();
    componente.abrirCrear();
    fixture.detectChanges();
    expect(componente.personalForm.tipo_personal).toBe('Administrativo');
    const nodosTipo = fixture.nativeElement.querySelectorAll(
      'select[name="tipo_personal"] option'
    ) as NodeListOf<HTMLOptionElement>;
    const opcionesTipo = Array.from(nodosTipo).map(opcion => opcion.textContent?.trim());
    expect(opcionesTipo).toEqual([
      'Administrativo',
      'Intendente',
      'Directivo',
      'Prefectura',
      'Mantenimiento'
    ]);
  });

  it('busca por puesto e informa cuántos resultados coinciden', () => {
    componente.filtroTexto = 'auxiliar administrativo';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('RICO POZOS ROXANA');
    expect(fixture.nativeElement.textContent).not.toContain('DOCENTE DE PRUEBA');
    expect(fixture.nativeElement.querySelector('.contador').textContent.trim()).toBe('1 resultado');
  });
});

describe('ListaPersonal en modo maestros', () => {
  let componente: ListaPersonal;
  let fixture: ComponentFixture<ListaPersonal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaPersonal],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { data: of({ modo: 'maestros' }) } },
        { provide: PersonalService, useValue: { getAll: () => of([personal, maestro]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ListaPersonal);
    componente = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('muestra solo maestros y fija ese tipo al crear', () => {
    expect(componente.esModoMaestros()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('DOCENTE DE PRUEBA');
    expect(fixture.nativeElement.textContent).not.toContain('RICO POZOS ROXANA');
    expect(fixture.nativeElement.querySelector('.tabla-simple.vidrio .tabla')).toBeTruthy();
    const nodosEncabezado = fixture.nativeElement.querySelectorAll(
      'thead th'
    ) as NodeListOf<HTMLTableCellElement>;
    const encabezados = Array.from(nodosEncabezado)
      .map(encabezado => encabezado.textContent?.trim());
    expect(encabezados).toEqual([
      'Clave',
      'Núm. empleado',
      'Nombre',
      'Imprimir'
    ]);
    expect(encabezados).not.toContain('Sede');
    expect(fixture.nativeElement.textContent).toContain('041345');
    expect(fixture.nativeElement.textContent).not.toContain('Matemáticas');
    expect(fixture.nativeElement.querySelector('.grupo-pills')).toBeNull();
    expect(fixture.nativeElement.querySelector('button[title="Editar"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('.btn-estatus.baja')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('tbody .acciones-fila .btn-icono').length).toBe(1);
    expect(fixture.nativeElement.querySelector('button[title="Horario contratado no disponible"]')).toBeNull();
    componente.abrirCrear();
    fixture.detectChanges();
    expect(componente.personalForm.tipo_personal).toBe('Maestro');
    expect(fixture.nativeElement.querySelector('select[name="tipo_personal"]')).toBeNull();
  });
});