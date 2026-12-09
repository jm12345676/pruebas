import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Personal } from '../../models/personal.model';
import { PersonalService } from '../../services/personal.service';

export interface FormatoCredencialPersonal {
  id: string;
  nombre: string;
  frente: string;
  orientacion?: 'VERTICAL' | 'HORIZONTAL';
}

export interface TablaVigencias {
  bach1: string;
  bach2: string;
  lic1: string;
  lic2: string;
  lic3: string;
  pos1: string;
  pos2: string;
}

export interface DatosCredencialView {
  id_personal?: number;
  clave: string;
  no_empleado: string;
  nombre: string;
  puesto: string;
  area: string;
  campus: string;
  fotografia: string;
  telefono_emergencia: string;
  activo: boolean;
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
  vigencias = signal<TablaVigencias>(this.construirVigenciasPorAnio(2026));

  // Firma digitalizada exactamente de la imagen proporcionada
  readonly firmaAutoridad = this.crearFirmaFisicaSvg();

  private readonly STORAGE_KEY = 'ives_formatos_credenciales_personal_v1';
  private readonly VIGENCIAS_STORAGE_KEY = 'ives_vigencias_docente_v1';

  private readonly PERSONAL_FICTICIO: DatosCredencialView = {
    id_personal: 1,
    clave: 'MECA-PF0324',
    no_empleado: 'PF0324',
    nombre: 'MENDOZA CASTILLO ALEJANDRA',
    puesto: 'Prestador de Servicios Profesionales Docentes',
    area: 'Docencia',
    campus: 'Campus Xalapa',
    fotografia: '',
    telefono_emergencia: '1234567890',
    activo: true
  };

  datosCredencial = computed<DatosCredencialView>(() => {
    const p = this.personal() as Partial<DatosCredencialView> | null;
    if (!p) return this.PERSONAL_FICTICIO;

    const esPrueba = (val?: string) => !val || val.trim().toLowerCase() === 'prueba';

    return {
      ...this.PERSONAL_FICTICIO,
      ...p,
      nombre: esPrueba(p.nombre) ? this.PERSONAL_FICTICIO.nombre : p.nombre!,
      clave: esPrueba(p.clave) ? this.PERSONAL_FICTICIO.clave : p.clave!,
      no_empleado: esPrueba(p.no_empleado) ? this.PERSONAL_FICTICIO.no_empleado : p.no_empleado!,
      puesto: esPrueba(p.puesto) ? this.PERSONAL_FICTICIO.puesto : p.puesto!,
      area: esPrueba(p.area) ? this.PERSONAL_FICTICIO.area : p.area!,
      campus: esPrueba(p.campus) ? this.PERSONAL_FICTICIO.campus : p.campus!,
      telefono_emergencia: esPrueba(p.telefono_emergencia)
        ? this.PERSONAL_FICTICIO.telefono_emergencia
        : p.telefono_emergencia!,
      activo: p.activo ?? true
    };
  });

  esMaestro = computed(() => {
    const p = this.datosCredencial();
    const texto = `${p.puesto ?? ''} ${p.area ?? ''}`.toLowerCase();
    return (
      texto.includes('docente') ||
      texto.includes('maestr') ||
      texto.includes('profesor') ||
      texto.includes('catedr')
    );
  });

  orientacion = signal<'VERTICAL' | 'HORIZONTAL'>('HORIZONTAL');

  formatos = signal<FormatoCredencialPersonal[]>([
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

  formatoActivoId = signal<string>('diseno-h-1');
  fondoFrente = this.crearPlantillaOficialHorizontal();

  editandoFormatoId = signal<string | null>(null);
  nuevoNombreFormato = signal<string>('');
  nuevoFrenteBase64 = signal<string>('');
  nombreArchivoFrente = signal<string>('');
  arrastrandoSobreFrente = signal<boolean>(false);
  errorFormularioFormato = signal<string>('');
  guardando = signal<boolean>(false);

  panelActivo = signal<'NINGUNO' | 'FORMATOS' | 'AGREGAR_FORMATO' | 'VIGENCIA'>('NINGUNO');
  tipoCodigo = signal<'BARRAS' | 'QR'>('BARRAS');

  codigoCompuesto = computed(() => {
    const p = this.datosCredencial();
    const clave = p.clave?.trim() ?? '';
    const emp = p.no_empleado?.trim() ?? '';
    if (clave && emp && !clave.includes(emp)) {
      return `${clave}-${emp}`;
    }
    return clave || emp;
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
      return;
    }

    this.personalService.getById(id).subscribe({
      next: persona => {
        this.personal.set(persona);
        this.advertenciaBajaVisible.set((persona as Partial<DatosCredencialView>).activo === false);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
      }
    });
  }

  private construirVigenciasPorAnio(anio: number): TablaVigencias {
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

  generarVigenciasPorAnio(anioStr: string): void {
    const anio = parseInt(anioStr, 10);
    if (!Number.isInteger(anio) || anio < 2020 || anio > 2099) return;
    this.anioBase.set(anio);
    const nuevas = this.construirVigenciasPorAnio(anio);
    this.vigencias.set(nuevas);
    this.persistirVigencias(nuevas);
  }

  actualizarCeldaVigencia(campo: keyof TablaVigencias, valor: string): void {
    const limpio = valor.toUpperCase();
    this.vigencias.update(actual => {
      const actualizado = { ...actual, [campo]: limpio };
      this.persistirVigencias(actualizado);
      return actualizado;
    });
  }

  actualizarVigencia(campo: keyof TablaVigencias, valor: string): void {
    this.actualizarCeldaVigencia(campo, valor);
  }

  private cargarVigenciasGuardadas(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(this.VIGENCIAS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<TablaVigencias>;
      this.vigencias.update(base => ({ ...base, ...parsed }));
    } catch {
      // Ignorar errores de lectura
    }
  }

  private persistirVigencias(datos: TablaVigencias): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(this.VIGENCIAS_STORAGE_KEY, JSON.stringify(datos));
    } catch {
      // Ignorar errores de cuota
    }
  }

  cambiarOrientacion(nuevaOrientacion: 'VERTICAL' | 'HORIZONTAL'): void {
    if (this.orientacion() === nuevaOrientacion) return;
    this.orientacion.set(nuevaOrientacion);
    const disponibles = this.formatosFiltrados();
    if (disponibles.length > 0) {
      this.seleccionarFormato(disponibles[0]);
    }
    this.cerrarFormularioFormato();
  }

  seleccionarFormato(formato: FormatoCredencialPersonal): void {
    this.formatoActivoId.set(formato.id);
    this.fondoFrente = formato.frente;
  }

  togglePanel(panel: 'FORMATOS' | 'AGREGAR_FORMATO' | 'VIGENCIA'): void {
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
    if (file) {
      this.procesarArchivoImagen(file);
    }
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
      if (typeof reader.result === 'string') {
        this.nuevoFrenteBase64.set(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  quitarImagen(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.nuevoFrenteBase64.set('');
    this.nombreArchivoFrente.set('');
  }

  guardarFormato(): void {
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

    const idEditando = this.editandoFormatoId();
    if (idEditando) {
      this.formatos.update(lista =>
        lista.map(item => (item.id === idEditando ? { ...item, nombre, frente } : item))
      );
      if (this.formatoActivoId() === idEditando) {
        this.fondoFrente = frente;
      }
    } else {
      const nuevoFormato: FormatoCredencialPersonal = {
        id: `custom-${Date.now()}`,
        nombre,
        frente,
        orientacion: this.orientacion()
      };
      this.formatos.update(lista => [...lista, nuevoFormato]);
      this.seleccionarFormato(nuevoFormato);
    }

    this.persistirFormatos();
    this.guardando.set(false);
    this.cerrarFormularioFormato();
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
      const guardados = JSON.parse(raw) as FormatoCredencialPersonal[];
      if (Array.isArray(guardados) && guardados.length > 0) {
        const personalizados = guardados.filter(f => f.id.startsWith('custom-'));
        if (personalizados.length > 0) {
          this.formatos.update(base => [...base, ...personalizados]);
        }
      }
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  private persistirFormatos(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const personalizados = this.formatos().filter(f => f.id.startsWith('custom-'));
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(personalizados));
    } catch {
      this.errorFormularioFormato.set('No se pudo guardar en el navegador por límite de espacio.');
    }
  }

  imprimirCredencial(): void {
    const persona = this.datosCredencial();
    if (persona.activo === false) {
      this.advertenciaBajaVisible.set(true);
      return;
    }

    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const esHorizontal = this.orientacion() === 'HORIZONTAL';
    const styleId = 'ives-print-page-orientation';
    let styleTag = document.getElementById(styleId) as HTMLStyleElement | null;

    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = styleId;
      document.head.appendChild(styleTag);
    }

    styleTag.textContent = `@page { size: ${esHorizontal ? '86mm 54mm' : '54mm 86mm'}; margin: 0; }`;
    window.print();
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

  /* ==================== FIRMA DIGITALIZADA EXACTA ==================== */
  private crearFirmaFisicaSvg(): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 135">
      <g fill="none" stroke="#0f172a" stroke-linecap="round" stroke-linejoin="round">
        <!-- Arco envolvente exterior (abajo-izquierda hacia la curva superior derecha y regreso) -->
        <path d="M98,118 C64,132 42,126 48,104 C56,74 114,44 166,28 C184,22 192,26 184,38 C172,56 116,84 68,104 C58,108 62,102 74,94 C106,72 134,54 148,46 C154,43 156,46 150,54 C140,68 130,86 138,98" stroke-width="2.5"/>
        <!-- Trazos centrales cruzados, lazo derecho y remate angular -->
        <path d="M84,82 C110,78 142,66 164,54 C172,50 176,54 172,64 L170,80 C170,83 174,80 182,74 M156,52 C164,48 172,52 168,60 C162,68 142,70 148,64 C154,58 176,56 180,58 C166,64 134,74 116,80 C138,70 186,54 212,50 C216,50 206,58 188,68" stroke-width="2.3"/>
        <!-- Relleno caligráfico denso en el cruce central -->
        <path d="M148,60 L176,53 M145,63 L178,56 M152,57 L172,52" stroke-width="3.2"/>
      </g>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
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
      <text x="162" y="74" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-weight="600" font-size="10" fill="#cbd5e1" letter-spacing="2">CREDENCIAL INSTITUCIONAL</text>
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