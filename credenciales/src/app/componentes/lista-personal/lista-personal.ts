import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { CreatePersonal, Personal, TipoPersonal } from '../../models/personal.model';
import { PersonalService } from '../../services/personal.service';
import { MenuModulos } from '../menu-modulos/menu-modulos';

type FiltroTipo = 'Todos' | TipoPersonal;
type FiltroEstatus = 'Todos' | 'Altas' | 'Bajas';

const TIPOS_PERSONAL: readonly TipoPersonal[] = [
  'Maestro',
  'Administrativo',
  'Intendente',
  'Directivo',
  'Prefectura',
  'Mantenimiento'
];

const TIPOS_PERSONAL_NO_MAESTROS: readonly TipoPersonal[] = [
  'Administrativo',
  'Intendente',
  'Directivo',
  'Prefectura',
  'Mantenimiento'
];

const PUESTOS_CATALOGO: readonly string[] = [
  'Prestador de Servicios Profesionales Docentes',
  'Prestador de Servicios',
  'Catedrático',
  'Coordinador Académico',
  'Auxiliar de Control Escolar',
  'Auxiliar Administrativo',
  'Intendente de Edificio',
  'Prefecto',
  'Personal de Mantenimiento'
];

@Component({
  selector: 'app-lista-personal',
  standalone: true,
  imports: [FormsModule, MenuModulos],
  templateUrl: './lista-personal.html',
  styleUrl: './lista-personal.css'
})
export class ListaPersonal implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly personalService = inject(PersonalService);
  private readonly puestosStorageKey = 'ives_puestos_personalizados';
  private readonly routeData = toSignal(this.route.data, { initialValue: { modo: 'personal' } });
  readonly modoVista = input<'maestros' | 'personal' | null>(null);

  readonly modo = computed<'maestros' | 'personal'>(() =>
    this.modoVista() ?? (this.routeData()['modo'] === 'maestros' ? 'maestros' : 'personal')
  );
  readonly esModoMaestros = computed(() => this.modo() === 'maestros');

  personalLista = signal<Personal[]>([]);
  puestosPersonalizados = signal<string[]>(this.leerPuestosPersonalizados());
  cargando = signal(false);
  error = signal('');
  cambiandoEstatusId = signal<number | null>(null);

  filtroTexto = '';
  filtroEstatus: FiltroEstatus = 'Todos';
  filtroTipo: FiltroTipo = 'Todos';
  filtroPuesto = '';

  modalAbierto = false;
  creandoPuesto = false;
  nuevoPuesto = '';
  guardando = signal(false);
  editandoId: number | null = null;
  formularioError = signal('');
  fotoPreview = signal('');
  private readonly vistaPrevia = new Map<number, string>();
  personalForm = this.formularioVacio();

  readonly estatusFiltro: readonly FiltroEstatus[] = ['Todos', 'Altas', 'Bajas'];
  readonly tiposPersonal = computed<readonly TipoPersonal[]>(() =>
    this.esModoMaestros() ? ['Maestro'] : TIPOS_PERSONAL_NO_MAESTROS
  );
  readonly tipoFiltro: readonly FiltroTipo[] = ['Todos', ...TIPOS_PERSONAL_NO_MAESTROS];

  readonly personalDelModo = computed(() =>
    this.personalLista().filter(personal =>
      this.esModoMaestros()
        ? personal.tipo_personal === 'Maestro'
        : personal.tipo_personal !== 'Maestro'
    )
  );

  get filaFiltrada(): Personal[] {
    const texto = this.filtroTexto.trim().toLocaleLowerCase();
    return this.personalDelModo().filter(personal => {
      const coincideTexto = !texto ||
        personal.nombre.toLocaleLowerCase().includes(texto) ||
        personal.clave.toLocaleLowerCase().includes(texto) ||
        personal.num_empleado.toLocaleLowerCase().includes(texto) ||
        personal.tipo_personal.toLocaleLowerCase().includes(texto) ||
        personal.puesto.toLocaleLowerCase().includes(texto);

      const coincideEstatus =
        this.filtroEstatus === 'Todos' ||
        (this.filtroEstatus === 'Altas' && personal.activo) ||
        (this.filtroEstatus === 'Bajas' && !personal.activo);

      const coincideTipo = this.esModoMaestros() ||
        this.filtroTipo === 'Todos' ||
        personal.tipo_personal === this.filtroTipo;
      const coincidePuesto = !this.filtroPuesto || personal.puesto === this.filtroPuesto;

      return coincideTexto && coincideEstatus && coincideTipo && coincidePuesto;
    });
  }

  readonly puestoDisponible = computed(() =>
    [...new Set(this.personalDelModo().map(personal => personal.puesto.trim()).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'es'))
  );

  readonly puestosOpciones = computed(() =>
    [...new Set([
      ...PUESTOS_CATALOGO,
      ...this.puestosPersonalizados(),
      ...this.personalLista().map(p => p.puesto.trim()).filter(Boolean)
    ])].sort((a, b) => a.localeCompare(b, 'es'))
  );

  get puedeGuardar(): boolean {
    const personal = this.personalForm;
    return Boolean(
      personal.clave.trim() &&
      personal.num_empleado.trim() &&
      personal.nombre.trim() &&
      personal.cedula_fiscal.trim() &&
      personal.puesto.trim() &&
      personal.especialidad.trim() &&
      personal.departamento.trim() &&
      personal.sede.trim() &&
      personal.telefono_emergencia.trim() &&
      !this.guardando()
    );
  }

  ngOnInit(): void {
    this.cargarPersonal();
  }

  abrirCrear(): void {
    this.editandoId = null;
    this.personalForm = this.formularioVacio();
    this.creandoPuesto = false;
    this.nuevoPuesto = '';
    this.fotoPreview.set('');
    this.formularioError.set('');
    this.modalAbierto = true;
  }

  abrirEditar(personal: Personal): void {
    this.editandoId = personal.id_personal;
    this.personalForm = {
      clave: personal.clave,
      num_empleado: personal.num_empleado,
      nombre: personal.nombre,
      cedula_fiscal: personal.cedula_fiscal,
      tipo_personal: this.esModoMaestros() ? 'Maestro' : personal.tipo_personal,
      puesto: personal.puesto,
      especialidad: personal.especialidad,
      departamento: personal.departamento,
      sede: personal.sede,
      nivel: personal.nivel || 'N/A',
      fotografia: personal.fotografia,
      telefono_emergencia: personal.telefono_emergencia,
      activo: personal.activo
    };
    this.creandoPuesto = false;
    this.nuevoPuesto = '';
    this.fotoPreview.set(this.vistaPrevia.get(personal.id_personal) ?? '');
    this.formularioError.set('');
    this.modalAbierto = true;
  }

  cerrarModal(): void {
    if (this.guardando()) return;
    this.creandoPuesto = false;
    this.nuevoPuesto = '';
    this.modalAbierto = false;
  }

  abrirNuevoPuesto(): void {
    this.nuevoPuesto = '';
    this.creandoPuesto = true;
  }

  cancelarNuevoPuesto(): void {
    this.nuevoPuesto = '';
    this.creandoPuesto = false;
  }

  confirmarNuevoPuesto(): void {
    const limpio = this.nuevoPuesto.trim();
    if (!limpio) return;

    const existente = this.puestosOpciones().find(
      p => p.toLocaleLowerCase() === limpio.toLocaleLowerCase()
    );
    const puestoFinal = existente ?? limpio;

    if (!existente) {
      const actualizados = [...new Set([...this.puestosPersonalizados(), puestoFinal])];
      this.puestosPersonalizados.set(actualizados);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.puestosStorageKey, JSON.stringify(actualizados));
      }
    }

    this.personalForm = { ...this.personalForm, puesto: puestoFinal };
    this.nuevoPuesto = '';
    this.creandoPuesto = false;
  }

  seleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.formularioError.set('Selecciona un archivo de imagen válido.');
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        this.formularioError.set('No se pudo leer la imagen seleccionada.');
        return;
      }
      this.personalForm = { ...this.personalForm, fotografia: file.name.slice(0, 50) };
      this.fotoPreview.set(reader.result);
      this.formularioError.set('');
    };
    reader.onerror = () => this.formularioError.set('No se pudo leer la imagen seleccionada.');
    reader.readAsDataURL(file);
  }

  quitarFoto(): void {
    this.personalForm = { ...this.personalForm, fotografia: 'sin_foto.jpg' };
    this.fotoPreview.set('');
  }

  guardar(): void {
    if (!this.puedeGuardar || this.guardando()) return;

    const personal: CreatePersonal = {
      ...this.personalForm,
      tipo_personal: this.esModoMaestros() ? 'Maestro' : this.personalForm.tipo_personal,
      clave: this.personalForm.clave.trim().toLocaleUpperCase(),
      num_empleado: this.personalForm.num_empleado.trim(),
      nombre: this.personalForm.nombre.trim().toLocaleUpperCase(),
      cedula_fiscal: this.personalForm.cedula_fiscal.trim().toLocaleUpperCase(),
      puesto: this.personalForm.puesto.trim(),
      especialidad: this.personalForm.especialidad.trim(),
      departamento: this.personalForm.departamento.trim(),
      sede: this.personalForm.sede.trim(),
      nivel: (this.personalForm.nivel || 'N/A').trim().toLocaleUpperCase(),
      fotografia: (this.personalForm.fotografia || 'sin_foto.jpg').slice(0, 50),
      telefono_emergencia: this.personalForm.telefono_emergencia.trim()
    };

    this.guardando.set(true);
    this.formularioError.set('');
    const solicitud = this.editandoId === null
      ? this.personalService.create(personal)
      : this.personalService.update(this.editandoId, personal);

    solicitud.subscribe({
      next: personalGuardado => {
        const vistaPrevia = this.fotoPreview();
        if (vistaPrevia) this.vistaPrevia.set(personalGuardado.id_personal, vistaPrevia);
        else if (personal.fotografia === 'sin_foto.jpg') this.vistaPrevia.delete(personalGuardado.id_personal);
        this.guardando.set(false);
        this.modalAbierto = false;
        this.cargarPersonal();
      },
      error: error => {
        this.guardando.set(false);
        this.formularioError.set(error instanceof Error
          ? error.message
          : 'No se pudo guardar el registro de personal.');
      }
    });
  }

  cambiarEstatus(personal: Personal): void {
    if (this.cambiandoEstatusId() !== null) return;
    const nuevoEstado = !personal.activo;
    const { id_personal, ...datos } = personal;

    this.cambiandoEstatusId.set(id_personal);
    this.error.set('');

    this.personalService.update(id_personal, { ...datos, activo: nuevoEstado }).subscribe({
      next: actualizado => {
        this.personalLista.update(lista =>
          lista.map(item => (item.id_personal === id_personal ? { ...item, activo: actualizado.activo } : item))
        );
        this.cambiandoEstatusId.set(null);
      },
      error: error => {
        this.cambiandoEstatusId.set(null);
        this.error.set(error instanceof Error ? error.message : 'No se pudo actualizar el estatus.');
      }
    });
  }

  eliminar(personal: Personal): void {
    if (!confirm(`¿Eliminar a ${personal.nombre} (${personal.clave})? Esta acción no se puede deshacer.`)) return;
    this.error.set('');
    this.personalService.delete(personal.id_personal).subscribe({
      next: () => this.personalLista.update(registro => registro.filter(p => p.id_personal !== personal.id_personal)),
      error: error => this.error.set(error instanceof Error ? error.message : 'No se pudo eliminar el registro.')
    });
  }

  verCredencial(personal: Personal): void {
    this.router.navigate(['/personal/credencial', personal.id_personal], {
      state: { fotoPreview: this.vistaPrevia.get(personal.id_personal) ?? '' }
    });
  }

  nombreFiltro(tipo: FiltroTipo): string {
    const etiquetas: Record<FiltroTipo, string> = {
      Todos: 'Todos',
      Maestro: 'Maestros',
      Administrativo: 'Administrativos',
      Intendente: 'Intendentes',
      Directivo: 'Directivos',
      Prefectura: 'Prefectura',
      Mantenimiento: 'Mantenimiento'
    };
    return etiquetas[tipo] ?? tipo;
  }

  private cargarPersonal(): void {
    this.cargando.set(true);
    this.error.set('');
    this.personalService.getAll().subscribe({
      next: personalLista => {
        this.personalLista.set(personalLista);
        this.cargando.set(false);
      },
      error: error => {
        this.error.set(error instanceof Error ? error.message : 'No se pudo cargar el personal.');
        this.cargando.set(false);
      }
    });
  }

  private leerPuestosPersonalizados(): string[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(this.puestosStorageKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  }

  private formularioVacio(): CreatePersonal {
    return {
      clave: '',
      num_empleado: '',
      nombre: '',
      cedula_fiscal: '',
      tipo_personal: this.esModoMaestros() ? 'Maestro' : 'Administrativo',
      puesto: '',
      especialidad: '',
      departamento: '',
      sede: '',
      nivel: 'N/A',
      fotografia: 'sin_foto.jpg',
      telefono_emergencia: '',
      activo: true
    };
  }
}