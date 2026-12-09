import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Alumno as AlumnoApi, EstatusAlumno } from '../../models/alumno';
import { timeout } from 'rxjs/operators';
import { Nivel } from '../../models/nivel';
import { BitacoraService } from '../../services/bitacora.service';
import { AlumnoService } from '../../services/alumno.service';
import { NivelService } from '../../services/nivel.service';

export interface Alumno {
  foto: string;
  nombre: string;
  matricula: string;
  carrera: string;
  rvoe: string;
  vigencia: string;
}

export interface FormatoCredencial {
  id: string;
  nombre: string;
  frente: string;
  orientacion?: 'VERTICAL' | 'HORIZONTAL';
}

@Component({
  selector: 'app-credenciales',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './credenciales.html',
  styleUrl: './credenciales.css'
})
export class Credenciales implements OnInit {
  @ViewChild('areaImpresion') areaImpresion!: ElementRef<HTMLElement>;

  private route = inject(ActivatedRoute);
  private readonly alumnoService = inject(AlumnoService);
  private readonly nivelService = inject(NivelService);
  private readonly bitacoraService = inject(BitacoraService);

  error = signal('');
  alumnoCargado = signal(false);
  estatusAlumno = signal<EstatusAlumno | null>(null);
  advertenciaBajaVisible = signal(false);
  private alumnoId: number | null = null;
  private vigenciaLocal = '';
  private fotoState = '';

  readonly mesesVigencia = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  mesVigencia = signal<string>('AGO');
  anioVigencia = signal<number>(new Date().getFullYear() + 1);

  private readonly STORAGE_KEY = 'ives_formatos_credenciales_v1';
  private readonly VIGENCIA_STORAGE_KEY = 'ives_vigencias_alumnos_v1';

  ngOnInit(): void {
    this.cargarPlantillaHorizontalDesdeBase();
    this.cargarFormatosGuardados();

    const navigationState = typeof history === 'undefined' || history.state === null
      ? {}
      : history.state as {
          vigencia?: unknown;
          foto?: unknown;
          fotoVistaPrevia?: unknown;
          alumno?: AlumnoApi;
          nivel?: Nivel;
        };

    if (typeof navigationState.foto === 'string' && navigationState.foto.startsWith('data:')) {
      this.fotoState = navigationState.foto;
    } else if (typeof navigationState.fotoVistaPrevia === 'string' && navigationState.fotoVistaPrevia.startsWith('data:')) {
      this.fotoState = navigationState.fotoVistaPrevia;
    }

    const matricula = this.route.snapshot.paramMap.get('matricula');
    if (!matricula) {
      this.error.set('No se indicó una matrícula válida.');
      return;
    }

    const guardada = this.obtenerVigenciaGuardada(matricula);
    const vigenciaInicial = typeof navigationState.vigencia === 'string' && navigationState.vigencia.trim()
      ? navigationState.vigencia.trim()
      : guardada;

    if (vigenciaInicial) {
      const formateada = this.formatearVigencia(vigenciaInicial);
      this.vigenciaLocal = formateada;
      this.sincronizarSelectorVigencia(formateada);
      this.alumno.update(actual => ({ ...actual, vigencia: formateada || '—' }));
    }

    const alumno = navigationState.alumno;
    if (alumno?.matricula === matricula) {
      const nivel = navigationState.nivel?.id_nivel === alumno.id_nivel
        ? navigationState.nivel
        : undefined;
      this.mostrarAlumno(alumno, nivel);
    } else {
      this.cargarAlumnoPorMatricula(matricula);
    }
  }

  private cargarAlumnoPorMatricula(matricula: string): void {
    this.alumnoService.getAll().pipe(timeout(20000)).subscribe({
      next: alumnos => {
        const encontrado = alumnos.find(alumno => alumno.matricula === matricula);
        if (!encontrado) {
          this.error.set('No se encontró el alumno solicitado.');
          this.alumno.set({
            foto: '',
            nombre: '',
            matricula,
            carrera: '',
            rvoe: '',
            vigencia: '—'
          });
          return;
        }
        this.mostrarAlumno(encontrado);
      },
      error: () => this.error.set('No se pudo cargar el alumno desde la API.')
    });
  }

  private mostrarAlumno(alumno: AlumnoApi, nivel?: Nivel): void {
    this.alumnoId = alumno.id_alumno;
    this.alumnoCargado.set(true);
    this.error.set('');
    this.estatusAlumno.set(alumno.estatus ?? 'Activo');
    this.advertenciaBajaVisible.set(alumno.estatus === 'Baja');

    const nombre = alumno.nombre_completo?.trim() ||
      `${alumno.nombre} ${alumno.apellido_paterno} ${alumno.apellido_materno}`.replace(/\s+/g, ' ').trim();

    const guardada = this.obtenerVigenciaGuardada(alumno.matricula);
    const vigenciaFinal = this.formatearVigencia(
      this.vigenciaLocal || guardada || alumno.vigencia || ''
    ) || '—';

    this.sincronizarSelectorVigencia(vigenciaFinal);

    const fotoResuelta = this.resolverFotografiaAlumno(alumno);

    this.alumno.update(actual => ({
      ...actual,
      nombre: nombre.toUpperCase(),
      matricula: alumno.matricula,
      carrera: nivel?.nombre ?? alumno.nombre_nivel ?? '',
      foto: fotoResuelta,
      rvoe: (nivel?.rvoe ?? actual.rvoe ?? '').toUpperCase(),
      vigencia: vigenciaFinal
    }));

    if (!nivel && alumno.id_nivel) {
      this.nivelService.getById(alumno.id_nivel).pipe(timeout(20000)).subscribe({
        next: nivelCargado => this.alumno.update(actual => ({
          ...actual,
          carrera: actual.carrera || nivelCargado.nombre,
          rvoe: (nivelCargado.rvoe ?? '').toUpperCase()
        })),
        error: () => this.error.set('No se pudo cargar el nivel académico del alumno.')
      });
    }
  }

  private resolverFotografiaAlumno(alumno: AlumnoApi): string {
    if (this.fotoState) {
      return this.fotoState;
    }

    const fotoGuardada = this.alumnoService.obtenerFotoLocal(alumno.id_alumno, alumno.matricula);
    if (fotoGuardada) {
      return fotoGuardada;
    }

    const fotoApi = (alumno.fotografia ?? '').trim();
    if (
      fotoApi &&
      fotoApi !== 'sin_foto.jpg' &&
      (fotoApi.startsWith('data:') || fotoApi.startsWith('http://') || fotoApi.startsWith('https://') || fotoApi.startsWith('/'))
    ) {
      return fotoApi;
    }

    return '';
  }

  private formatearVigencia(valor: string): string {
    const limpio = (valor ?? '').trim().toUpperCase();
    if (!limpio || limpio === '—') return '';

    const matchIso = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(limpio);
    if (matchIso) {
      const anio = matchIso[1];
      const mesIdx = parseInt(matchIso[2], 10) - 1;
      const mesNombre = this.mesesVigencia[mesIdx];
      if (mesNombre) {
        return `${mesNombre} ${anio}`;
      }
    }

    return limpio;
  }

  private sincronizarSelectorVigencia(vigencia: string): void {
    const match = /^([A-Z]{3})\s+(\d{4})/.exec(vigencia.trim().toUpperCase());
    if (match) {
      if (this.mesesVigencia.includes(match[1])) {
        this.mesVigencia.set(match[1]);
      }
      const anio = parseInt(match[2], 10);
      if (Number.isInteger(anio)) {
        this.anioVigencia.set(anio);
      }
    }
  }

  readonly fondoReverso = '/img/Group%202030.png';
  readonly firmaAutoridad = '/img/uwuowo.jpeg';

  orientacion = signal<'VERTICAL' | 'HORIZONTAL'>('VERTICAL');

  formatos = signal<FormatoCredencial[]>([
    {
      id: 'diseno-1',
      nombre: 'Diseño 1',
      frente: '/img/Group%202029.png',
      orientacion: 'VERTICAL'
    },
    {
      id: 'diseno-2',
      nombre: 'Diseño 2',
      frente: this.crearPlantillaAlternativaLimpia(),
      orientacion: 'VERTICAL'
    },
    {
      id: 'diseno-h-1',
      nombre: 'Diseño 1',
      frente: this.crearPlantillaHorizontalDiseno1(),
      orientacion: 'HORIZONTAL'
    },
    {
      id: 'diseno-h-2',
      nombre: 'Diseño 2',
      frente: this.crearPlantillaHorizontalLimpia(),
      orientacion: 'HORIZONTAL'
    }
  ]);

  formatosFiltrados = computed(() =>
    this.formatos().filter(f => (f.orientacion ?? 'VERTICAL') === this.orientacion())
  );

  formatoActivoId = signal<string>('diseno-1');
  fondoFrente = '/img/Group%202029.png';

  editandoFormatoId = signal<string | null>(null);
  nuevoNombreFormato = signal<string>('');
  nuevoFrenteBase64 = signal<string>('');
  nombreArchivoFrente = signal<string>('');
  arrastrandoSobreFrente = signal<boolean>(false);
  errorFormularioFormato = signal<string>('');
  guardando = signal<boolean>(false);

  alumno = signal<Alumno>({
    foto: '',
    nombre: '',
    matricula: '',
    carrera: '',
    rvoe: '',
    vigencia: '—'
  });

  panelActivo = signal<'NINGUNO' | 'VIGENCIA' | 'FORMATOS' | 'AGREGAR_FORMATO'>('NINGUNO');
  tipoCodigo = signal<'BARRAS' | 'QR'>('QR');

  qrDataUrl = computed(() => {
    const matricula = encodeURIComponent(this.alumno().matricula.trim());
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&ecc=L&margin=0&color=000000&bgcolor=ffffff&data=${matricula}`;
  });

  codigoBarras = computed(() => this.generarCodigoBarras(this.alumno().matricula.trim()));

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

  private generarCodigoBarras(texto: string): string {
    if (typeof document === 'undefined' || !texto) return '';

    const soloDigito = /^\d+$/.test(texto) && texto.length % 2 === 0;
    const valor: number[] = [];

    if (soloDigito) {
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

    const modulo = 4;
    const margen = 10;
    const alto = 120;

    const patron = valor.map(v => this.PATRON_CODE128[v]).join('');
    const totalModulo = patron.split('').reduce((s, n) => s + parseInt(n, 10), 0);

    const canvas = document.createElement('canvas');
    canvas.width = (totalModulo + margen * 2) * modulo;
    canvas.height = alto;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#000000';
    let x = margen * modulo;
    let esBarra = true;
    for (const n of patron) {
      const ancho = parseInt(n, 10) * modulo;
      if (esBarra) ctx.fillRect(x, 0, ancho, alto);
      x += ancho;
      esBarra = !esBarra;
    }

    return canvas.toDataURL('image/png');
  }

  cambiarOrientacion(nueva: 'VERTICAL' | 'HORIZONTAL'): void {
    if (this.orientacion() === nueva) return;

    this.orientacion.set(nueva);
    if (this.panelActivo() === 'AGREGAR_FORMATO') {
      this.cerrarFormularioFormato();
    }

    const disponibles = this.formatosFiltrados();
    if (disponibles.length > 0) {
      this.seleccionarFormato(disponibles[0]);
    }
  }

  private cargarPlantillaHorizontalDesdeBase(): void {
    if (typeof document === 'undefined') return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 824;
      canvas.height = 534;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 824, 534);

      const altoHeader = 162;
      const srcH = Math.round(img.height * 0.43);
      ctx.drawImage(img, 0, 0, img.width, srcH, 0, 0, 824, altoHeader);

      ctx.fillStyle = '#d4af37';
      ctx.fillRect(0, altoHeader, 824, 5);

      ctx.fillStyle = '#0B2859';
      ctx.fillRect(0, 522, 824, 12);

      const dataUrl = canvas.toDataURL('image/png');
      this.formatos.update(lista =>
        lista.map(f =>
          f.id === 'diseno-h-1' && !f.frente.startsWith('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAzo')
            ? { ...f, frente: dataUrl }
            : f
        )
      );

      if (this.formatoActivoId() === 'diseno-h-1') {
        const actual = this.formatos().find(f => f.id === 'diseno-h-1');
        if (actual) this.fondoFrente = actual.frente;
      }
    };
    img.src = '/img/Group%202029.png';
  }

  private crearPlantillaHorizontalDiseno1(): string {
    if (typeof document === 'undefined') return '/img/Group%202029.png';

    const canvas = document.createElement('canvas');
    canvas.width = 824;
    canvas.height = 534;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '/img/Group%202029.png';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 824, 534);

    ctx.fillStyle = '#0B2859';
    ctx.fillRect(0, 0, 824, 162);

    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, 162, 824, 5);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IVES  |  #SOMOS LINCES', 412, 95);

    ctx.fillStyle = '#0B2859';
    ctx.fillRect(0, 522, 824, 12);

    return canvas.toDataURL('image/png');
  }

  private crearPlantillaAlternativaLimpia(): string {
    if (typeof document === 'undefined') return '/img/Group%202029.png';

    const canvas = document.createElement('canvas');
    canvas.width = 534;
    canvas.height = 824;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '/img/Group%202029.png';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 534, 824);

    const grad = ctx.createLinearGradient(0, 0, 534, 340);
    grad.addColorStop(0, '#0B2859');
    grad.addColorStop(1, '#174276');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(534, 0);
    ctx.lineTo(534, 295);
    ctx.quadraticCurveTo(267, 355, 0, 295);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 299);
    ctx.quadraticCurveTo(267, 359, 534, 299);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UNIVERSIDAD IVES', 267, 95);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText('CREDENCIAL OFICIAL', 267, 130);

    ctx.fillStyle = '#0B2859';
    ctx.fillRect(0, 810, 534, 14);

    return canvas.toDataURL('image/png');
  }

  private crearPlantillaHorizontalLimpia(): string {
    if (typeof document === 'undefined') return '/img/Group%202029.png';

    const canvas = document.createElement('canvas');
    canvas.width = 824;
    canvas.height = 534;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '/img/Group%202029.png';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 824, 534);

    const grad = ctx.createLinearGradient(0, 0, 824, 162);
    grad.addColorStop(0, '#0B2859');
    grad.addColorStop(1, '#174276');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 824, 162);

    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, 162, 824, 5);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('UNIVERSIDAD IVES', 38, 78);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText('CREDENCIAL ESCOLAR OFICIAL', 40, 114);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.arc(756, 81, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 21px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IVES', 756, 88);

    ctx.fillStyle = '#0B2859';
    ctx.fillRect(0, 522, 824, 12);

    return canvas.toDataURL('image/png');
  }

  private cargarFormatosGuardados(): void {
    if (typeof localStorage === 'undefined') return;

    try {
      const guardadoRaw = localStorage.getItem(this.STORAGE_KEY);
      if (!guardadoRaw) return;

      const guardados: FormatoCredencial[] = JSON.parse(guardadoRaw);
      if (!Array.isArray(guardados) || guardados.length === 0) return;

      this.formatos.update(actuales => {
        const mapa = new Map<string, FormatoCredencial>(actuales.map(f => [f.id, f]));
        for (const item of guardados) {
          mapa.set(item.id, {
            ...item,
            orientacion: item.orientacion ?? 'VERTICAL'
          });
        }
        return Array.from(mapa.values());
      });

      const activo = this.formatos().find(f => f.id === this.formatoActivoId());
      if (activo) {
        this.fondoFrente = activo.frente;
      }
    } catch {
      console.warn('No se pudieron leer los formatos locales.');
    }
  }

  private persistirEnNavegador(lista: FormatoCredencial[]): void {
    if (typeof localStorage === 'undefined') {
      throw new Error('El almacenamiento local no está disponible.');
    }
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(lista));
  }

  togglePanel(panel: 'VIGENCIA' | 'FORMATOS' | 'AGREGAR_FORMATO'): void {
    this.errorFormularioFormato.set('');

    if (panel === 'AGREGAR_FORMATO') {
      if (this.panelActivo() === 'AGREGAR_FORMATO') {
        this.cerrarFormularioFormato();
      } else {
        this.editandoFormatoId.set(null);
        this.nuevoNombreFormato.set('');
        this.nuevoFrenteBase64.set('');
        this.nombreArchivoFrente.set('');
        this.panelActivo.set('AGREGAR_FORMATO');
      }
      return;
    }

    if (this.panelActivo() === 'AGREGAR_FORMATO') {
      this.restaurarVistaPreviaActual();
    }

    this.panelActivo.update(actual => (actual === panel ? 'NINGUNO' : panel));
  }

  actualizarAnioVigencia(valor: string): void {
    const anio = parseInt(valor, 10);
    if (Number.isInteger(anio)) {
      this.anioVigencia.set(anio);
    }
  }

  aplicarVigenciaRapida(mes: string, anioStr: string): void {
    const anio = parseInt(anioStr, 10);
    if (!mes || !Number.isInteger(anio) || anio < 2020 || anio > 2099) return;
    this.mesVigencia.set(mes);
    this.anioVigencia.set(anio);
    this.actualizarVigencia(`${mes} ${anio}`);
  }

  actualizarVigencia(nuevaVigencia: string): void {
    const formateada = this.formatearVigencia(nuevaVigencia);
    this.vigenciaLocal = formateada;
    this.sincronizarSelectorVigencia(formateada);

    this.alumno.update(actual => ({
      ...actual,
      vigencia: formateada || '—'
    }));

    const matricula = this.alumno().matricula.trim();
    if (matricula) {
      this.guardarVigenciaLocal(matricula, formateada);
    }

    this.panelActivo.set('NINGUNO');
  }

  private obtenerVigenciaGuardada(matricula: string): string {
    if (typeof localStorage === 'undefined' || !matricula) return '';
    try {
      const raw = localStorage.getItem(this.VIGENCIA_STORAGE_KEY);
      if (!raw) return '';
      const mapa = JSON.parse(raw) as Record<string, string>;
      return mapa[matricula] ?? '';
    } catch {
      return '';
    }
  }

  private guardarVigenciaLocal(matricula: string, vigencia: string): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(this.VIGENCIA_STORAGE_KEY);
      const mapa: Record<string, string> = raw ? JSON.parse(raw) : {};
      if (vigencia) {
        mapa[matricula] = vigencia;
      } else {
        delete mapa[matricula];
      }
      localStorage.setItem(this.VIGENCIA_STORAGE_KEY, JSON.stringify(mapa));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  iniciarEdicionFormatoActivo(): void {
    const actual = this.formatos().find(f => f.id === this.formatoActivoId());
    if (!actual) return;

    this.editandoFormatoId.set(actual.id);
    this.nuevoNombreFormato.set(actual.nombre);
    this.nuevoFrenteBase64.set(actual.frente);
    this.nombreArchivoFrente.set(
      actual.frente.startsWith('data:') ? `${actual.nombre}.png` : actual.frente.split('/').pop() || 'Plantilla actual'
    );
    this.errorFormularioFormato.set('');
    this.panelActivo.set('AGREGAR_FORMATO');
  }

  seleccionarFormato(formato: FormatoCredencial): void {
    this.formatoActivoId.set(formato.id);
    this.fondoFrente = formato.frente;
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.arrastrandoSobreFrente.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.arrastrandoSobreFrente.set(false);
  }

  onDropArchivo(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.arrastrandoSobreFrente.set(false);

    const file = event.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      this.procesarImagenOptimizada(file);
    }
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.procesarImagenOptimizada(file);
    input.value = '';
  }

  private procesarImagenOptimizada(file: File): void {
    this.errorFormularioFormato.set('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        this.errorFormularioFormato.set('No se pudo leer la imagen seleccionada.');
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 900;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            const escala = maxDim / Math.max(w, h);
            w = Math.round(w * escala);
            h = Math.round(h * escala);
          }

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            this.errorFormularioFormato.set('No se pudo procesar la imagen seleccionada.');
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const pngBase64 = canvas.toDataURL('image/png');
          this.nuevoFrenteBase64.set(pngBase64);
          this.nombreArchivoFrente.set(file.name.replace(/\.[^.]+$/, '') + '.png');
          this.fondoFrente = pngBase64;
        } catch {
          this.errorFormularioFormato.set('No se pudo procesar la imagen seleccionada.');
        }
      };
      img.onerror = () => this.errorFormularioFormato.set('El archivo seleccionado no es una imagen válida.');
      img.src = reader.result;
    };
    reader.onerror = () => this.errorFormularioFormato.set('No se pudo leer la imagen seleccionada.');
    reader.readAsDataURL(file);
  }

  quitarImagen(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.nuevoFrenteBase64.set('');
    this.nombreArchivoFrente.set('');
    this.restaurarVistaPreviaActual();
  }

  private restaurarVistaPreviaActual(): void {
    const formatoActual = this.formatosFiltrados().find(f => f.id === this.formatoActivoId())
      ?? this.formatosFiltrados()[0];
    this.fondoFrente = formatoActual?.frente || '/img/Group%202029.png';
  }

  cerrarFormularioFormato(): void {
    this.restaurarVistaPreviaActual();
    this.editandoFormatoId.set(null);
    this.nuevoNombreFormato.set('');
    this.nuevoFrenteBase64.set('');
    this.nombreArchivoFrente.set('');
    this.errorFormularioFormato.set('');
    this.panelActivo.set('NINGUNO');
  }

  guardarFormato(): void {
    if (this.guardando()) return;
    const nombre = this.nuevoNombreFormato().trim();
    const frente = this.nuevoFrenteBase64();
    const idEnEdicion = this.editandoFormatoId();
    const orientacionActual = this.orientacion();

    if (!nombre) {
      this.errorFormularioFormato.set('Ingresa un nombre para el formato.');
      return;
    }

    if (!frente) {
      this.errorFormularioFormato.set('Selecciona la imagen frontal de la credencial.');
      return;
    }

    this.guardando.set(true);
    this.errorFormularioFormato.set('');

    try {
      const formatoGuardado: FormatoCredencial = {
        id: idEnEdicion || `formato-${Date.now()}`,
        nombre,
        orientacion: orientacionActual,
        frente
      };

      const listaActualizada = idEnEdicion
        ? this.formatos().map(f => (f.id === idEnEdicion ? formatoGuardado : f))
        : [...this.formatos(), formatoGuardado];

      this.persistirEnNavegador(listaActualizada);

      this.formatos.set(listaActualizada);
      this.formatoActivoId.set(formatoGuardado.id);
      this.fondoFrente = formatoGuardado.frente;

      this.editandoFormatoId.set(null);
      this.nuevoNombreFormato.set('');
      this.nuevoFrenteBase64.set('');
      this.nombreArchivoFrente.set('');
      this.panelActivo.set('NINGUNO');
    } catch {
      this.errorFormularioFormato.set('No se pudo guardar el diseño en este navegador. Revisa el espacio disponible.');
    } finally {
      this.guardando.set(false);
    }
  }

  alternarCodigo(tipo?: 'BARRAS' | 'QR'): void {
    this.tipoCodigo.update(actual => tipo ?? (actual === 'BARRAS' ? 'QR' : 'BARRAS'));
  }

  cerrarAdvertenciaBaja(): void {
    this.advertenciaBajaVisible.set(false);
  }

  onErrorFotoAlumno(): void {
    this.alumno.update(actual => ({ ...actual, foto: '' }));
  }

  onErrorImagen(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }

  imprimirCredencial(): void {
    if (!this.alumnoCargado() || this.alumnoId === null) {
      this.error.set('No se puede imprimir porque no se cargó un alumno válido.');
      return;
    }
    if (this.estatusAlumno() === 'Baja') {
      this.advertenciaBajaVisible.set(true);
      return;
    }

    this.panelActivo.set('NINGUNO');

    const nodo = this.areaImpresion?.nativeElement;
    if (!nodo) {
      this.error.set('No se encontró la vista previa para imprimir.');
      return;
    }

    const esHorizontal = this.orientacion() === 'HORIZONTAL';
    const pageW = esHorizontal ? '86mm' : '54mm';
    const pageH = esHorizontal ? '54mm' : '86mm';
    const lienzoW = esHorizontal ? '425px' : '267px';
    const lienzoH = esHorizontal ? '267px' : '425px';

    const clon = nodo.cloneNode(true) as HTMLElement;
    clon.querySelectorAll('.no-print').forEach(el => el.remove());

    const estilos = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(el => el.outerHTML)
      .join('\n');

    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      this.error.set('No se pudo preparar la credencial para imprimir.');
      return;
    }

    doc.open();
    doc.write(`
      <!doctype html>
      <html lang="es">
      <head>
        <meta charset="utf-8">
        <base href="${document.baseURI}">
        ${estilos}
        <style>
          @page {
            size: ${pageW} ${pageH};
            margin: 0;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            box-sizing: border-box;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: ${pageW} !important;
            background: #ffffff !important;
            font-family: Arial, Helvetica, "Segoe UI", Roboto, sans-serif;
          }
          .credenciales-grid {
            display: block !important;
            width: ${pageW} !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .credencial-card {
            width: ${pageW} !important;
            height: ${pageH} !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            border: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            page-break-after: always !important;
            break-after: page !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .credencial-card:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
          .lienzo-credencial {
            width: ${lienzoW} !important;
            height: ${lienzoH} !important;
            margin: 0 !important;
            border-radius: 0 !important;
            zoom: 0.7644 !important;
          }
        </style>
      </head>
      <body>${clon.outerHTML}</body>
      </html>
    `);
    doc.close();

    const cargas = Array.from(doc.images).map(img =>
      img.complete ? Promise.resolve() : new Promise<void>(r => { img.onload = img.onerror = () => r(); })
    );

    Promise.all(cargas).then(() => {
      setTimeout(() => {
        const ventana = iframe.contentWindow;
        if (!ventana) {
          iframe.remove();
          this.error.set('No se pudo abrir la ventana de impresión.');
          return;
        }
        try {
          ventana.focus();
          ventana.print();
        } catch {
          iframe.remove();
          this.error.set('No se pudo iniciar la impresión de la credencial.');
          return;
        }
        this.registrarConsulta();
        setTimeout(() => iframe.remove(), 1000);
      }, 150);
    });
  }

  private registrarConsulta(): void {
    if (this.alumnoId === null) return;
    const hoy = new Date();
    const fecha = [
      hoy.getFullYear(),
      String(hoy.getMonth() + 1).padStart(2, '0'),
      String(hoy.getDate()).padStart(2, '0')
    ].join('-');

    this.bitacoraService.create({ fecha, id_alumno: this.alumnoId }).pipe(timeout(20000)).subscribe({
      error: () => this.error.set('La credencial se imprimió, pero no se pudo registrar en la bitácora.')
    });
  }
}