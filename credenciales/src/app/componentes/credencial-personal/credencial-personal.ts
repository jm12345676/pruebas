import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { timeout } from 'rxjs/operators';
import { Personal } from '../../models/personal.model';
import { PersonalService } from '../../services/personal.service';
import { BitacoraService } from '../../services/bitacora.service';

export interface FormatoCredencial {
  id: string;
  nombre: string;
  frente: string;
  orientacion?: 'VERTICAL' | 'HORIZONTAL';
}

export interface TablaVigenciasDocente {
  bach1: string;
  bach2: string;
  lic1: string;
  lic2: string;
  lic3: string;
  pos1: string;
  pos2: string;
}

@Component({
  selector: 'app-credencial-personal',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './credencial-personal.html',
  styleUrl: './credencial-personal.css'
})
export class CredencialPersonal implements OnInit {
  @ViewChild('areaImpresion') areaImpresion!: ElementRef<HTMLElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly personalService = inject(PersonalService);

  personal = signal<Personal | null>(null);
  cargando = signal(true);
  error = signal('');
  advertenciaBajaVisible = signal(false);

  anioBase = signal<number>(2026);
  vigencias = signal<TablaVigenciasDocente>(this.construirVigenciasPorAnio(2026));
  errorVigencias = signal('');

  readonly firmaAutoridad = '/img/uwuowo.jpeg';
  private readonly STORAGE_KEY = 'ives_formatos_credenciales_personal_v4';
  private readonly VIGENCIAS_STORAGE_KEY = 'ives_vigencias_docente_v1';

  private readonly PERSONAL_FICTICIO = {
    id_personal: 1,
    clave: 'PF0324',
    num_empleado: '041344',
    nombre: 'MENDOZA CASTILLO ALEJANDRA',
    cedula_fiscal: 'MECA850412HDF',
    tipo_personal: 'DOCENTE',
    puesto: 'Prestador de Servicios Profesionales Docentes',
    especialidad: 'Licenciatura en Derecho',
    departamento: 'Dirección de Licenciaturas',
    sede: 'Campus Xalapa',
    nivel: 'LDE',
    fotografia: '',
    telefono_emergencia: '228 186 7081',
    activo: true
  };

  datosCredencial = computed(() => {
    const p = this.personal();
    if (!p) return null;

    const esPrueba = (val?: string) => !val || val.trim().toLowerCase() === 'prueba';

    return {
      ...this.PERSONAL_FICTICIO,
      ...p,
      nombre: esPrueba(p.nombre) ? this.PERSONAL_FICTICIO.nombre : p.nombre,
      puesto: esPrueba(p.puesto) ? this.PERSONAL_FICTICIO.puesto : p.puesto,
      clave: esPrueba(p.clave) ? this.PERSONAL_FICTICIO.clave : p.clave,
      num_empleado: esPrueba(p.num_empleado) ? this.PERSONAL_FICTICIO.num_empleado : p.num_empleado,
      cedula_fiscal: esPrueba(p.cedula_fiscal) ? this.PERSONAL_FICTICIO.cedula_fiscal : p.cedula_fiscal,
      sede: esPrueba(p.sede) ? this.PERSONAL_FICTICIO.sede : p.sede,
      tipo_personal: esPrueba(p.tipo_personal) ? this.PERSONAL_FICTICIO.tipo_personal : p.tipo_personal,
      telefono_emergencia: esPrueba(p.telefono_emergencia)
        ? this.PERSONAL_FICTICIO.telefono_emergencia
        : p.telefono_emergencia
    };
  });

  /**
   * Habilita la edición de vigencias únicamente en credenciales de maestro / docente
   */
  esMaestro = computed(() => {
    const p = this.datosCredencial();
    if (!p) return false;
    const tipo = (p.tipo_personal ?? '').toUpperCase();
    const puesto = (p.puesto ?? '').toUpperCase();
    return (
      tipo.includes('DOCENTE') ||
      tipo.includes('MAESTRO') ||
      tipo.includes('PROFESOR') ||
      puesto.includes('DOCENTE') ||
      puesto.includes('MAESTRO') ||
      puesto.includes('PROFESOR')
    );
  });

  orientacion = signal<'VERTICAL' | 'HORIZONTAL'>('VERTICAL');

  formatos = signal<FormatoCredencial[]>([
    {
      id: 'diseno-1',
      nombre: 'Diseño 1 (Oficial)',
      frente: this.crearPlantillaOficialVertical(),
      orientacion: 'VERTICAL'
    },
    {
      id: 'diseno-2',
      nombre: 'Diseño 2 (Alternativo)',
      frente: this.crearPlantillaAlternativaVertical(),
      orientacion: 'VERTICAL'
    },
    {
      id: 'diseno-h-1',
      nombre: 'Diseño 1 (Horizontal)',
      frente: this.crearPlantillaOficialHorizontal(),
      orientacion: 'HORIZONTAL'
    },
    {
      id: 'diseno-h-2',
      nombre: 'Diseño 2 (Alternativo)',
      frente: this.crearPlantillaAlternativaHorizontal(),
      orientacion: 'HORIZONTAL'
    }
  ]);

  formatosFiltrados = computed(() =>
    this.formatos().filter(f => (f.orientacion ?? 'VERTICAL') === this.orientacion())
  );

  formatoActivoId = signal<string>('diseno-1');
  fondoFrente = this.crearPlantillaOficialVertical();

  editandoFormatoId = signal<string | null>(null);
  nuevoNombreFormato = signal<string>('');
  nuevoFrenteBase64 = signal<string>('');
  nombreArchivoFrente = signal<string>('');
  arrastrandoSobreFrente = signal<boolean>(false);
  errorFormularioFormato = signal<string>('');
  guardando = signal<boolean>(false);

  panelActivo = signal<'NINGUNO' | 'VIGENCIA' | 'FORMATOS' | 'AGREGAR_FORMATO'>('NINGUNO');
  tipoCodigo = signal<'BARRAS' | 'QR'>('BARRAS');

  codigoCompuesto = computed(() => {
    const p = this.datosCredencial();
    if (!p) return '';
    const clave = p.clave?.trim() ?? '';
    const rfcPrefijo = (p.cedula_fiscal ?? '').trim().slice(0, 4).toUpperCase();
    return rfcPrefijo ? `${rfcPrefijo}-${clave}` : clave;
  });

  qrDataUrl = computed(() => {
    const valor = encodeURIComponent(this.codigoCompuesto());
    return `https://api.qrserver.com/v1/create-qr-code/?size=360x360&ecc=M&margin=0&color=000000&bgcolor=ffffff&data=${valor}`;
  });

  codigoBarras = computed(() => this.generarCodigoBarras(this.codigoCompuesto()));

  private readonly PATRON_CODE128: string[] = [
    '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
    '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
    '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
    '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
    '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
    '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
    '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
    '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
    '114131','311141','411131','211412','211214','211232','2331112'
  ];

  ngOnInit(): void {
    this.cargarFormatosGuardados();
    this.cargarVigenciasGuardadas();

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.cargando.set(false);
      this.error.set('No se indicó un ID válido para el registro de personal.');
      return;
    }

    this.personalService.getById(id).pipe(timeout(20000)).subscribe({
      next: personal => {
        this.personal.set(personal);
        this.advertenciaBajaVisible.set(personal.activo === false);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.error.set('No se pudo cargar el registro de personal.');
      }
    });
  }

  /* ==================== VIGENCIAS DOCENTES ==================== */

  private construirVigenciasPorAnio(anio: number): TablaVigenciasDocente {
    const sig = anio + 1;
    return {
      bach1: `AGO ${anio} - ENE ${sig}`,
      bach2: `FEB ${sig} - JUL ${sig}`,
      lic1: `SEP ${anio} - DIC ${anio}`,
      lic2: `ENE ${sig} - ABR ${sig}`,
      lic3: `MAY ${sig} - AGO ${sig}`,
      pos1: `SEP ${anio} - FEB ${sig}`,
      pos2: `MAR ${sig} - AGO ${sig}`
    };
  }

  generarVigenciasPorAnio(anioTexto: string): void {
    const anio = Number(anioTexto);
    if (!Number.isInteger(anio) || anio < 2020 || anio > 2099) {
      this.errorVigencias.set('Ingresa un año entre 2020 y 2099.');
      return;
    }
    this.errorVigencias.set('');
    this.anioBase.set(anio);
    const nuevas = this.construirVigenciasPorAnio(anio);
    this.vigencias.set(nuevas);
    this.persistirVigencias(nuevas);
  }

  actualizarCeldaVigencia(campo: keyof TablaVigenciasDocente, valor: string): void {
    const limpio = valor.toUpperCase();
    this.vigencias.update(actual => {
      const actualizado = { ...actual, [campo]: limpio };
      this.persistirVigencias(actualizado);
      return actualizado;
    });
  }

  private cargarVigenciasGuardadas(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(this.VIGENCIAS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<TablaVigenciasDocente>;
      this.vigencias.update(base => ({ ...base, ...parsed }));
    } catch {
      // Ignorar errores de lectura
    }
  }

  private persistirVigencias(tabla: TablaVigenciasDocente): void {
    if (typeof localStorage === 'undefined') {
      this.errorVigencias.set('No se pudieron guardar las vigencias en este navegador.');
      return;
    }
    try {
      localStorage.setItem(this.VIGENCIAS_STORAGE_KEY, JSON.stringify(tabla));
      this.errorVigencias.set('');
    } catch {
      this.errorVigencias.set('No se pudieron guardar las vigencias en este navegador.');
    }
  }

  /* ==================== ORIENTACIÓN Y FORMATOS ==================== */

  cambiarOrientacion(nuevaOrientacion: 'VERTICAL' | 'HORIZONTAL'): void {
    if (this.orientacion() === nuevaOrientacion) return;
    this.orientacion.set(nuevaOrientacion);
    const disponibles = this.formatosFiltrados();
    if (disponibles.length > 0) {
      this.seleccionarFormato(disponibles[0]);
    }
    this.cerrarFormularioFormato();
  }

  seleccionarFormato(formato: FormatoCredencial): void {
    this.formatoActivoId.set(formato.id);
    this.fondoFrente = formato.frente;
  }

  togglePanel(panel: 'VIGENCIA' | 'FORMATOS' | 'AGREGAR_FORMATO'): void {
    if (this.panelActivo() === panel) {
      this.panelActivo.set('NINGUNO');
      if (panel === 'AGREGAR_FORMATO') {
        this.resetFormularioFormato();
      }
      return;
    }
    if (panel === 'AGREGAR_FORMATO') {
      this.resetFormularioFormato();
    }
    this.panelActivo.set(panel);
  }

  alternarCodigo(tipo: 'BARRAS' | 'QR'): void {
    this.tipoCodigo.set(tipo);
  }

  iniciarEdicionFormatoActivo(): void {
    const activo = this.formatos().find(f => f.id === this.formatoActivoId());
    if (!activo) return;
    this.editandoFormatoId.set(activo.id);
    this.nuevoNombreFormato.set(activo.nombre);
    this.nuevoFrenteBase64.set(activo.frente);
    this.nombreArchivoFrente.set(`${activo.nombre}.png`);
    this.errorFormularioFormato.set('');
    this.panelActivo.set('AGREGAR_FORMATO');
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.arrastrandoSobreFrente.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.arrastrandoSobreFrente.set(false);
  }

  onDropArchivo(event: DragEvent): void {
    event.preventDefault();
    this.arrastrandoSobreFrente.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    this.procesarArchivoImagen(file);
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.procesarArchivoImagen(file);
    }
    input.value = '';
  }

  private procesarArchivoImagen(file: File): void {
    if (!file.type.startsWith('image/')) {
      this.errorFormularioFormato.set('El archivo debe ser una imagen PNG, JPG o WEBP.');
      return;
    }
    this.errorFormularioFormato.set('');
    this.nombreArchivoFrente.set(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        this.errorFormularioFormato.set('No se pudo leer la imagen seleccionada.');
        return;
      }
      this.nuevoFrenteBase64.set(reader.result);
    };
    reader.onerror = () => this.errorFormularioFormato.set('No se pudo leer la imagen seleccionada.');
    reader.readAsDataURL(file);
  }

  private restaurarVistaPreviaActual(): void {
    const formatoActual = this.formatosFiltrados().find(formato => formato.id === this.formatoActivoId())
      ?? this.formatosFiltrados()[0];
    if (formatoActual) this.fondoFrente = formatoActual.frente;
  }

  quitarImagen(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.nuevoFrenteBase64.set('');
    this.nombreArchivoFrente.set('');
    this.restaurarVistaPreviaActual();
  }

  guardarFormato(): void {
    if (this.guardando()) return;
    const nombre = this.nuevoNombreFormato().trim();
    const frente = this.nuevoFrenteBase64();

    if (!nombre) {
      this.errorFormularioFormato.set('Ingresa un nombre para el diseño.');
      return;
    }
    if (!frente) {
      this.errorFormularioFormato.set('Selecciona o arrastra una imagen frontal.');
      return;
    }

    this.guardando.set(true);
    this.errorFormularioFormato.set('');

    try {
      const idEditando = this.editandoFormatoId();
      const actual = this.formatos();
      const formatoGuardado: FormatoCredencial = {
        id: idEditando ?? `custom-${Date.now()}`,
        nombre,
        frente,
        orientacion: idEditando
          ? actual.find(item => item.id === idEditando)?.orientacion ?? this.orientacion()
          : this.orientacion()
      };
      const actualizados = idEditando
        ? actual.map(item => item.id === idEditando ? formatoGuardado : item)
        : [...actual, formatoGuardado];

      this.persistirFormatos(actualizados);
      this.formatos.set(actualizados);
      this.seleccionarFormato(formatoGuardado);
      this.cerrarFormularioFormato();
    } catch {
      this.errorFormularioFormato.set('No se pudo guardar el diseño en este navegador. Revisa el espacio disponible.');
    } finally {
      this.guardando.set(false);
    }
  }

  cerrarFormularioFormato(): void {
    this.resetFormularioFormato();
    this.panelActivo.set('NINGUNO');
  }

  private resetFormularioFormato(): void {
    this.editandoFormatoId.set(null);
    this.nuevoNombreFormato.set('');
    this.nuevoFrenteBase64.set('');
    this.nombreArchivoFrente.set('');
    this.arrastrandoSobreFrente.set(false);
    this.errorFormularioFormato.set('');
  }

  private cargarFormatosGuardados(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return;
      const guardados: unknown = JSON.parse(raw);
      if (!Array.isArray(guardados)) return;
      this.formatos.update(base => {
        const porId = new Map(base.map(formato => [formato.id, formato]));
        for (const item of guardados) {
          if (!this.esFormatoCredencial(item)) continue;
          porId.set(item.id, { ...item, orientacion: item.orientacion ?? 'VERTICAL' });
        }
        return Array.from(porId.values());
      });
      const activo = this.formatos().find(formato => formato.id === this.formatoActivoId());
      if (activo) this.fondoFrente = activo.frente;
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  private esFormatoCredencial(formato: unknown): formato is FormatoCredencial {
    if (typeof formato !== 'object' || formato === null) return false;
    const registro = formato as Record<string, unknown>;
    const orientacion = registro['orientacion'];
    return typeof registro['id'] === 'string' &&
      typeof registro['nombre'] === 'string' &&
      typeof registro['frente'] === 'string' &&
      (orientacion === undefined || orientacion === 'VERTICAL' || orientacion === 'HORIZONTAL');
  }

  private persistirFormatos(formatos: FormatoCredencial[]): void {
    if (typeof localStorage === 'undefined') {
      throw new Error('El almacenamiento local no está disponible.');
    }
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(formatos));
  }

  imprimirCredencial(): void {
    const p = this.datosCredencial();
    if (!p) {
      this.error.set('No se puede imprimir porque no se cargó el registro de personal.');
      return;
    }
    if (p.activo === false) {
      this.advertenciaBajaVisible.set(true);
      return;
    }
    if (typeof window !== 'undefined') {
      window.print();
      try {
        BitacoraService.registrarImpresionPersonal({
          id_personal: p.id_personal,
          nombre_personal: p.nombre
        });
      } catch {
        this.error.set('La credencial se imprimió, pero no se pudo registrar en la bitácora.');
      }
    }
  }

  cerrarAdvertenciaBaja(): void {
    this.advertenciaBajaVisible.set(false);
  }

  onErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.visibility = 'hidden';
  }

  private generarCodigoBarras(texto: string): string {
    if (typeof document === 'undefined' || !texto) return '';

    const soloDigitosPares = /^\d+$/.test(texto) && texto.length % 2 === 0;
    const valor: number[] = [];

    if (soloDigitosPares) {
      valor.push(105);
      for (let i = 0; i < texto.length; i += 2) {
        valor.push(parseInt(texto.substring(i, i + 2), 10));
      }
    } else {
      valor.push(104);
      for (const c of texto) {
        const codigo = c.charCodeAt(0);
        if (codigo < 32 || codigo > 126) return '';
        valor.push(codigo - 32);
      }
    }

    let suma = valor[0];
    for (let i = 1; i < valor.length; i++) {
      suma += valor[i] * i;
    }
    valor.push(suma % 103);
    valor.push(106);

    const modulos = valor.map(v => this.PATRON_CODE128[v] ?? '').join('');
    if (!modulos) return '';

    const anchoModulo = 4;
    const margen = 4;
    const alto = 130;
    const totalModulos = Array.from(modulos).reduce((acc, d) => acc + Number(d), 0);

    const canvas = document.createElement('canvas');
    canvas.width = (totalModulos + margen * 2) * anchoModulo;
    canvas.height = alto;

    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#000000';
    let x = margen * anchoModulo;
    for (let i = 0; i < modulos.length; i++) {
      const ancho = Number(modulos[i]) * anchoModulo;
      if (i % 2 === 0) {
        ctx.fillRect(x, 0, ancho, alto);
      }
      x += ancho;
    }

    return canvas.toDataURL('image/png');
  }

  /* ==================== PLANTILLAS SVG ==================== */

  private crearPlantillaOficialVertical(): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 324 516">
      <defs>
        <linearGradient id="bgAzul" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#032b59"/>
          <stop offset="60%" stop-color="#0d4a8a"/>
          <stop offset="100%" stop-color="#063163"/>
        </linearGradient>
      </defs>

      <rect width="324" height="516" fill="#ffffff"/>
      <polygon points="0,335 324,500 324,516 0,516" fill="#f1f5f9"/>
      <polygon points="0,265 324,430 324,475 0,310" fill="#f8fafc"/>
      <polygon points="60,220 324,355 324,400 20,245" fill="#f1f5f9" opacity="0.75"/>

      <path d="M0,0 H324 V224 Q324,242 306,242 H18 Q0,242 0,224 Z" fill="url(#bgAzul)"/>

      <g opacity="0.15" fill="#93c5fd">
        <polygon points="0,115 260,60 260,215 0,228"/>
        <rect x="24" y="125" width="36" height="72" rx="3" fill="#021d3d"/>
        <rect x="115" y="112" width="42" height="68" rx="3" fill="#021d3d"/>
        <rect x="188" y="98" width="46" height="72" rx="3" fill="#021d3d"/>
      </g>

      <g transform="translate(112, 16) scale(0.46)">
        <path d="M98 16 H22 V66 C22 93 43 108 66 108 C76 108 85 105 92 100" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>
        <rect x="46" y="28" width="9" height="9" fill="#ffffff"/>
        <rect x="46" y="42" width="9" height="9" fill="#ffffff"/>
        <rect x="46" y="56" width="9" height="9" fill="#ffffff"/>
        <rect x="34" y="35" width="9" height="9" fill="#ffffff"/>
        <rect x="34" y="49" width="9" height="9" fill="#ffffff"/>
        <rect x="23" y="42" width="8" height="8" fill="#ffffff"/>
        <rect x="59" y="26" width="14" height="58" fill="#ffffff"/>
        <polygon points="76,36 90,36 99,66 111,36 125,36 105,84 92,84" fill="#ffffff"/>
        <polygon points="113,12 126,12 117,29 105,29" fill="#ffffff"/>
        <path d="M123 60 C123 44 134 35 148 35 C162 35 171 44 171 59 V64 H136 C137 71 142 75 149 75 C154 75 158 73 161 70 L170 77 C165 82 157 85 148 85 C133 85 123 75 123 60 Z M136 55 H158 C157 49 153 45 148 45 C142 45 137 49 136 55 Z" fill="#ffffff"/>
        <path d="M173 74 L182 66 C186 71 192 74 198 74 C203 74 206 72 206 69 C206 66 203 65 195 63 C182 60 175 56 175 47 C175 38 183 32 195 32 C204 32 211 35 216 40 L208 48 C204 44 199 42 194 42 C190 42 187 44 187 46 C187 49 190 50 198 52 C211 55 218 59 218 68 C218 78 210 85 197 85 C187 85 178 81 173 74 Z" fill="#ffffff"/>
      </g>

      <text x="162" y="92" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-style="italic" font-weight="900" font-size="24" fill="#f59e0b" letter-spacing="1">
        <tspan fill="#ffffff" font-size="18">#</tspan>SOMOS
      </text>
      <text x="162" y="111" text-anchor="middle" font-family="Georgia, cursive, serif" font-style="italic" font-weight="700" font-size="21" fill="#ffffff">
        Linces
      </text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  private crearPlantillaAlternativaVertical(): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 324 516">
      <rect width="324" height="516" fill="#ffffff"/>
      <polygon points="0,380 324,490 324,516 0,516" fill="#e2e8f0"/>
      <path d="M0,0 H324 V210 Q162,240 0,210 Z" fill="#0f294a"/>
      <path d="M0,206 Q162,236 324,206 V215 Q162,245 0,215 Z" fill="#f59e0b"/>
      <text x="162" y="54" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-weight="800" font-size="20" fill="#ffffff" letter-spacing="1">UNIVERSIDAD IVES</text>
      <text x="162" y="74" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-weight="600" font-size="10" fill="#cbd5e1" letter-spacing="2">PERSONAL INSTITUCIONAL</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  private crearPlantillaOficialHorizontal(): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 516 324">
      <defs>
        <linearGradient id="bgAzulH" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#032b59"/>
          <stop offset="100%" stop-color="#0d4a8a"/>
        </linearGradient>
      </defs>
      <rect width="516" height="324" fill="#ffffff"/>
      <polygon points="160,324 516,180 516,324" fill="#f1f5f9"/>
      <path d="M0,0 H516 V94 Q516,106 504,106 H12 Q0,106 0,94 Z" fill="url(#bgAzulH)"/>

      <g transform="translate(22, 22) scale(0.48)">
        <path d="M98 16 H22 V66 C22 93 43 108 66 108 C76 108 85 105 92 100" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>
        <rect x="46" y="28" width="9" height="9" fill="#ffffff"/>
        <rect x="46" y="42" width="9" height="9" fill="#ffffff"/>
        <rect x="46" y="56" width="9" height="9" fill="#ffffff"/>
        <rect x="34" y="35" width="9" height="9" fill="#ffffff"/>
        <rect x="34" y="49" width="9" height="9" fill="#ffffff"/>
        <rect x="23" y="42" width="8" height="8" fill="#ffffff"/>
        <rect x="59" y="26" width="14" height="58" fill="#ffffff"/>
        <polygon points="76,36 90,36 99,66 111,36 125,36 105,84 92,84" fill="#ffffff"/>
        <polygon points="113,12 126,12 117,29 105,29" fill="#ffffff"/>
        <path d="M123 60 C123 44 134 35 148 35 C162 35 171 44 171 59 V64 H136 C137 71 142 75 149 75 C154 75 158 73 161 70 L170 77 C165 82 157 85 148 85 C133 85 123 75 123 60 Z M136 55 H158 C157 49 153 45 148 45 C142 45 137 49 136 55 Z" fill="#ffffff"/>
        <path d="M173 74 L182 66 C186 71 192 74 198 74 C203 74 206 72 206 69 C206 66 203 65 195 63 C182 60 175 56 175 47 C175 38 183 32 195 32 C204 32 211 35 216 40 L208 48 C204 44 199 42 194 42 C190 42 187 44 187 46 C187 49 190 50 198 52 C211 55 218 59 218 68 C218 78 210 85 197 85 C187 85 178 81 173 74 Z" fill="#ffffff"/>
      </g>

      <text x="485" y="54" text-anchor="end" font-family="Arial Black, Impact, sans-serif" font-style="italic" font-weight="900" font-size="24" fill="#f59e0b">
        <tspan fill="#ffffff" font-size="18">#</tspan>SOMOS <tspan font-family="Georgia, serif" fill="#ffffff" font-size="22">Linces</tspan>
      </text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  private crearPlantillaAlternativaHorizontal(): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 516 324">
      <rect width="516" height="324" fill="#ffffff"/>
      <rect width="516" height="86" fill="#0b3866"/>
      <rect y="86" width="516" height="5" fill="#f59e0b"/>
      <text x="258" y="46" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-weight="800" font-size="18" fill="#ffffff" letter-spacing="1">UNIVERSIDAD IVES</text>
      <text x="258" y="66" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-weight="600" font-size="10" fill="#cbd5e1" letter-spacing="2">CREDENCIAL INSTITUCIONAL</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }
}
