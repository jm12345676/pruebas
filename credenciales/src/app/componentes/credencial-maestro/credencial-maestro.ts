import { DOCUMENT } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Maestro } from '../../models/maestro.model';
import { MaestroService } from '../../services/maestro.servicce';

interface FormatoCredencial {
  id: string;
  nombre: string;
  orientacion: 'VERTICAL' | 'HORIZONTAL';
  frenteUrl: string;
}

export interface VigenciasDocente {
  bachillerato: string[];
  licenciatura: string[];
  posgrado: string[];
}

@Component({
  selector: 'app-credencial-maestro',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './credencial-maestro.html',
  styleUrl: './credencial-maestro.css'
})
export class CredencialMaestro implements OnInit, OnDestroy {
  private readonly maestroService = inject(MaestroService);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);

  private readonly storageFormatosKey = 'ives_formatos_credencial_maestros_v2';
  private readonly printStyleElementId = 'ives-print-orientacion-maestro';

  readonly cargando = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly maestro = signal<Maestro | null>(null);
  readonly datosCredencial = this.maestro;
  readonly fotoPreview = signal<string>('');

  // Siempre inicia en VERTICAL
  readonly orientacion = signal<'VERTICAL' | 'HORIZONTAL'>('VERTICAL');
  readonly tipoCodigo = signal<'QR' | 'BARRAS'>('BARRAS');
  readonly panelActivo = signal<'NINGUNO' | 'VIGENCIA' | 'FORMATOS' | 'AGREGAR_FORMATO'>('NINGUNO');
  readonly advertenciaBajaVisible = signal<boolean>(false);

  readonly firmaAutoridad = '/img/firma.png';
  readonly rutaRegreso = '/maestros';

  // ==================== VIGENCIAS DOCENTE ====================
  readonly anioBaseVigencia = signal<number>(2026);
  readonly vigencias = signal<VigenciasDocente>(this.generarVigenciasPorAnio(2026));

  // ==================== FORMATOS / PLANTILLAS ====================
  readonly formatos = signal<FormatoCredencial[]>(this.cargarFormatosIniciales());
  readonly formatoActivoId = signal<string>('default-vertical');

  readonly formatosFiltrados = computed(() =>
    this.formatos().filter((f) => f.orientacion === this.orientacion())
  );

  readonly editandoFormatoId = signal<string | null>(null);
  readonly nuevoNombreFormato = signal<string>('');
  readonly nuevoFrenteBase64 = signal<string>('');
  readonly nombreArchivoFrente = signal<string>('');
  readonly arrastrandoSobreFrente = signal<boolean>(false);
  readonly errorFormularioFormato = signal<string | null>(null);
  readonly guardando = signal<boolean>(false);

  get fondoFrente(): string {
    const activo = this.formatos().find((f) => f.id === this.formatoActivoId());
    if (activo && activo.orientacion === this.orientacion()) {
      return activo.frenteUrl;
    }
    const primeroDeOrientacion = this.formatosFiltrados()[0];
    return primeroDeOrientacion?.frenteUrl || '/img/11.png';
  }

  // ==================== CÓDIGO COMPUESTO, QR Y BARRAS ====================
  readonly codigoCompuesto = computed<string>(() => {
    const m = this.maestro();
    if (!m) return 'MECA-PF0000';
    if (m.clave) return String(m.clave).trim().toUpperCase();

    const idPad = String(m.id_maestro ?? 0).padStart(3, '0');
    const emp = m.num_empleado || `EMP${String(m.id_maestro ?? 0).padStart(5, '0')}`;
    return `DOC-2026-${idPad}-${emp}`;
  });

  readonly qrDataUrl = computed<string>(() => {
    const data = encodeURIComponent(this.codigoCompuesto());
    return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=0&data=${data}`;
  });

  readonly codigoBarras = computed<string>(() => {
    return this.generarCode128DataUrl(this.codigoCompuesto());
  });

  ngOnInit(): void {
    const navState = history.state as { fotoPreview?: string; orientacion?: string } | undefined;
    if (navState?.fotoPreview) {
      this.fotoPreview.set(navState.fotoPreview);
    }

    const orientacionQuery = this.route.snapshot.queryParamMap.get('orientacion');
    const orientacionInicial: 'VERTICAL' | 'HORIZONTAL' =
      orientacionQuery === 'HORIZONTAL' || navState?.orientacion === 'HORIZONTAL'
        ? 'HORIZONTAL'
        : 'VERTICAL';

    this.orientacion.set(orientacionInicial);
    const formatoInicial = this.formatosFiltrados()[0];
    if (formatoInicial) {
      this.formatoActivoId.set(formatoInicial.id);
    }
    this.sincronizarOrientacionImpresion(orientacionInicial);

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.error.set('No se proporcionó un identificador de maestro válido.');
      return;
    }
    this.cargarMaestro(id);
  }

  ngOnDestroy(): void {
    const styleEl = this.document.getElementById(this.printStyleElementId);
    styleEl?.remove();
  }

  private cargarMaestro(id: number): void {
    this.cargando.set(true);
    this.error.set(null);

    this.maestroService.getById(id).subscribe({
      next: (respuesta: unknown) => {
        const docente = this.normalizarMaestro(respuesta, id);
        if (!docente) {
          this.error.set('No se encontró la información del maestro.');
          this.cargando.set(false);
          return;
        }
        this.maestro.set(docente);
        this.cargando.set(false);
      },
      error: (err: unknown) => {
        this.error.set(
          err instanceof Error
            ? err.message
            : 'No se pudo cargar la información del maestro desde el servidor.'
        );
        this.cargando.set(false);
      }
    });
  }

  private normalizarMaestro(respuesta: unknown, idFallback: number): Maestro | null {
    if (!respuesta || typeof respuesta !== 'object') return null;

    const cuerpo = respuesta as Record<string, unknown>;
    const crudo = Array.isArray(respuesta)
      ? (respuesta[0] as Record<string, unknown> | undefined)
      : cuerpo['data'] && typeof cuerpo['data'] === 'object' && !Array.isArray(cuerpo['data'])
        ? (cuerpo['data'] as Record<string, unknown>)
        : cuerpo['maestro'] && typeof cuerpo['maestro'] === 'object' && !Array.isArray(cuerpo['maestro'])
          ? (cuerpo['maestro'] as Record<string, unknown>)
          : cuerpo;

    if (!crudo) return null;

    return {
      id_maestro: Number(crudo['id_maestro'] ?? crudo['id'] ?? idFallback),
      clave: String(crudo['clave'] ?? crudo['clave_maestro'] ?? crudo['matricula'] ?? ''),
      num_empleado: String(crudo['num_empleado'] ?? crudo['numero_empleado'] ?? crudo['no_empleado'] ?? ''),
      nombre: String(crudo['nombre'] ?? crudo['nombre_completo'] ?? ''),
      cedula_fiscal: String(crudo['cedula_fiscal'] ?? crudo['rfc'] ?? ''),
      puesto: String(crudo['puesto'] ?? crudo['categoria'] ?? crudo['especialidad'] ?? 'Docente'),
      especialidad: String(crudo['especialidad'] ?? ''),
      departamento: String(crudo['departamento'] ?? crudo['academia'] ?? ''),
      sede: String(crudo['sede'] ?? ''),
      nivel: String(crudo['nivel'] ?? 'N/A'),
      fotografia: String(crudo['fotografia'] ?? 'sin_foto.jpg'),
      telefono_emergencia: String(crudo['telefono_emergencia'] ?? crudo['telefono'] ?? ''),
      activo: crudo['activo'] === undefined ? true : Boolean(crudo['activo'])
    };
  }

  private generarCode128DataUrl(texto: string): string {
    const limpio = (texto || 'MECA-PF0000').trim();
    const patrones: string[] = [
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

    const codigos: number[] = [104];
    let checksum = 104;

    for (let i = 0; i < limpio.length; i++) {
      const code = limpio.charCodeAt(i);
      const val = code >= 32 && code <= 126 ? code - 32 : 0;
      codigos.push(val);
      checksum += val * (i + 1);
    }

    codigos.push(checksum % 103);
    codigos.push(106);

    const secuencia = codigos.map((c) => patrones[c]).join('');
    const modulos = secuencia.split('').reduce((acc, n) => acc + Number(n), 0);

    const escala = 2;
    const quietZone = 10;
    const alto = 64;

    const canvas = this.document.createElement('canvas');
    canvas.width = (modulos + quietZone * 2) * escala;
    canvas.height = alto;

    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#000000';
    let x = quietZone * escala;
    for (let i = 0; i < secuencia.length; i++) {
      const ancho = Number(secuencia[i]) * escala;
      if (i % 2 === 0) {
        ctx.fillRect(x, 0, ancho, alto);
      }
      x += ancho;
    }

    return canvas.toDataURL('image/png');
  }

  // ==================== CONTROLES DE CREDENCIAL ====================
  cambiarOrientacion(nueva: 'VERTICAL' | 'HORIZONTAL'): void {
    this.orientacion.set(nueva);
    this.sincronizarOrientacionImpresion(nueva);

    const disponible = this.formatosFiltrados()[0];
    if (disponible) {
      this.formatoActivoId.set(disponible.id);
    }
    if (this.panelActivo() === 'AGREGAR_FORMATO') {
      this.cerrarFormularioFormato();
    }
  }

  alternarCodigo(tipo: 'QR' | 'BARRAS'): void {
    this.tipoCodigo.set(tipo);
  }

  togglePanel(panel: 'VIGENCIA' | 'FORMATOS' | 'AGREGAR_FORMATO'): void {
    if (panel === 'AGREGAR_FORMATO' && this.panelActivo() !== 'AGREGAR_FORMATO') {
      this.editandoFormatoId.set(null);
      this.nuevoNombreFormato.set('');
      this.nuevoFrenteBase64.set('');
      this.nombreArchivoFrente.set('');
      this.errorFormularioFormato.set(null);
    }
    this.panelActivo.update((actual) => (actual === panel ? 'NINGUNO' : panel));
  }

  imprimirCredencial(): void {
    if (this.maestro()?.activo === false) {
      this.advertenciaBajaVisible.set(true);
      return;
    }
    this.sincronizarOrientacionImpresion(this.orientacion());
    window.print();
  }

  cerrarAdvertenciaBaja(): void {
    this.advertenciaBajaVisible.set(false);
  }

  private sincronizarOrientacionImpresion(orientacion: 'VERTICAL' | 'HORIZONTAL'): void {
    const head = this.document?.head;
    if (!head) return;

    let styleEl = this.document.getElementById(this.printStyleElementId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = this.document.createElement('style');
      styleEl.id = this.printStyleElementId;
      head.appendChild(styleEl);
    }

    styleEl.textContent =
      orientacion === 'HORIZONTAL'
        ? '@page { size: 86mm 54mm; margin: 0; }'
        : '@page { size: 54mm 86mm; margin: 0; }';
  }

  // ==================== MÉTODOS DE VIGENCIA DOCENTE ====================
  aplicarAnioVigencia(valor: string): void {
    const anio = Number(valor);
    if (!Number.isInteger(anio) || anio < 2020 || anio > 2099) return;
    this.anioBaseVigencia.set(anio);
    this.vigencias.set(this.generarVigenciasPorAnio(anio));
  }

  actualizarPeriodo(
    nivel: 'bachillerato' | 'licenciatura' | 'posgrado',
    indice: number,
    valor: string
  ): void {
    const limpio = valor.toUpperCase();
    this.vigencias.update((actual) => {
      const copia = [...actual[nivel]];
      copia[indice] = limpio;
      return { ...actual, [nivel]: copia };
    });
  }

  formatearPeriodoCelda(periodo: string): string {
    return (periodo || '').replace(/\s*-\s*/, '\n');
  }

  private generarVigenciasPorAnio(anio: number): VigenciasDocente {
    const sig = anio + 1;
    return {
      bachillerato: [`AGO ${anio} - ENE ${sig}`, `FEB ${sig} - JUL ${sig}`],
      licenciatura: [`SEP ${anio} - DIC ${anio}`, `ENE ${sig} - ABR ${sig}`, `MAY ${sig} - AGO ${sig}`],
      posgrado: [`SEP ${anio} - FEB ${sig}`, `MAR ${sig} - AGO ${sig}`]
    };
  }

  // ==================== GESTIÓN DE FORMATOS ====================
  seleccionarFormato(item: FormatoCredencial): void {
    this.formatoActivoId.set(item.id);
  }

  iniciarEdicionFormatoActivo(): void {
    const actual =
      this.formatos().find((f) => f.id === this.formatoActivoId()) ?? this.formatosFiltrados()[0];
    if (!actual) return;

    this.editandoFormatoId.set(actual.id);
    this.nuevoNombreFormato.set(actual.nombre);
    this.nuevoFrenteBase64.set(actual.frenteUrl);
    this.nombreArchivoFrente.set(`${actual.nombre}.png`);
    this.errorFormularioFormato.set(null);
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
    const archivo = event.dataTransfer?.files?.[0];
    if (archivo) {
      this.procesarArchivoImagen(archivo);
    }
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (archivo) {
      this.procesarArchivoImagen(archivo);
    }
    input.value = '';
  }

  private procesarArchivoImagen(archivo: File): void {
    if (!archivo.type.startsWith('image/')) {
      this.errorFormularioFormato.set('Selecciona un archivo de imagen válido (PNG, JPG o WEBP).');
      return;
    }
    this.errorFormularioFormato.set(null);
    this.nombreArchivoFrente.set(archivo.name);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.nuevoFrenteBase64.set(reader.result);
      }
    };
    reader.readAsDataURL(archivo);
  }

  quitarImagen(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.nuevoFrenteBase64.set('');
    this.nombreArchivoFrente.set('');
  }

  guardarFormato(): void {
    const nombre = this.nuevoNombreFormato().trim();
    const frenteUrl = this.nuevoFrenteBase64().trim();

    if (!nombre) {
      this.errorFormularioFormato.set('Ingresa un nombre para el diseño.');
      return;
    }
    if (!frenteUrl) {
      this.errorFormularioFormato.set('Sube la imagen de plantilla frontal.');
      return;
    }

    this.guardando.set(true);
    this.errorFormularioFormato.set(null);

    const idEditando = this.editandoFormatoId();
    if (idEditando) {
      const actualizados = this.formatos().map((item) =>
        item.id === idEditando ? { ...item, nombre, frenteUrl } : item
      );
      this.formatos.set(actualizados);
      this.guardarFormatosStorage(actualizados);
      this.formatoActivoId.set(idEditando);
    } else {
      const nuevoId = `fmt-${Date.now()}`;
      const nuevo: FormatoCredencial = {
        id: nuevoId,
        nombre,
        orientacion: this.orientacion(),
        frenteUrl
      };
      const actualizados = [...this.formatos(), nuevo];
      this.formatos.set(actualizados);
      this.guardarFormatosStorage(actualizados);
      this.formatoActivoId.set(nuevoId);
    }

    this.guardando.set(false);
    this.cerrarFormularioFormato();
    this.panelActivo.set('FORMATOS');
  }

  cerrarFormularioFormato(): void {
    this.editandoFormatoId.set(null);
    this.nuevoNombreFormato.set('');
    this.nuevoFrenteBase64.set('');
    this.nombreArchivoFrente.set('');
    this.errorFormularioFormato.set(null);
    this.panelActivo.set('NINGUNO');
  }

  onErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.dataset['fallbackAplicado']) return;
    img.dataset['fallbackAplicado'] = 'true';
    img.src =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="270" height="430" viewBox="0 0 270 430">' +
          '<rect width="270" height="430" fill="#f8fafc"/>' +
          '<path d="M0 0 H270 V185 Q270 200 255 200 H15 Q0 200 0 185 Z" fill="#0B2859"/>' +
          '<text x="135" y="56" text-anchor="middle" fill="#ffffff" font-family="Arial" font-weight="900" font-size="30">IVES</text>' +
          '<text x="135" y="84" text-anchor="middle" fill="#f59e0b" font-family="Arial" font-weight="800" font-size="14">#SOMOS Linces</text>' +
        '</svg>'
      );
  }

  onErrorFirma(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.dataset['fallbackAplicado']) return;
    img.dataset['fallbackAplicado'] = 'true';
    img.src =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="60" viewBox="0 0 180 60">' +
          '<line x1="15" y1="52" x2="165" y2="52" stroke="#111111" stroke-width="1.5"/>' +
        '</svg>'
      );
  }

  private cargarFormatosIniciales(): FormatoCredencial[] {
    try {
      const guardado = localStorage.getItem(this.storageFormatosKey);
      if (guardado) {
        const parsed = JSON.parse(guardado);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignorar errores de almacenamiento local
    }

    return [
      {
        id: 'default-vertical',
        nombre: 'Institucional Vertical',
        orientacion: 'VERTICAL',
        frenteUrl: '/img/11.png'
      },
      {
        id: 'default-horizontal',
        nombre: 'Institucional Horizontal',
        orientacion: 'HORIZONTAL',
        frenteUrl: '/img/11.png'
      }
    ];
  }

  private guardarFormatosStorage(lista: FormatoCredencial[]): void {
    try {
      localStorage.setItem(this.storageFormatosKey, JSON.stringify(lista));
    } catch {
      // Ignorar si excede cuota de localStorage
    }
  }
}