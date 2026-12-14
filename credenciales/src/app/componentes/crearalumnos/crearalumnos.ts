import { ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { timeout } from 'rxjs/operators';
import { AlumnoService } from '../../services/alumno.service';
import { EscuelaService } from '../../services/escuela.service';
import { NivelService } from '../../services/nivel.service';
import { CreateAlumno } from '../../models/alumno';
import { Escuela } from '../../models/escuela';
import { Nivel } from '../../models/nivel';

@Component({
  selector: 'app-crearalumnos',
  imports: [FormsModule, RouterLink],
  templateUrl: './crearalumnos.html',
  styleUrl: './crearalumnos.css',
})
export class CrearAlumno implements OnInit {
  limpiarEstadoMatricula(): void {
    if (this.modalMatriculaDuplicada) {
      this.modalMatriculaDuplicada = false;
      this.cdr.detectChanges();
    }
  }

  limpiarTelefono(event: Event): void {
    const input = event.target as HTMLInputElement;
    const soloDigitos = input.value.replace(/\D/g, '').slice(0, 10);
    input.value = soloDigitos;
    this.nuevo.numero_emergencia = soloDigitos;
  }

  private static readonly MESES_ABREVIADOS: Record<string, string> = {
    '01': 'ENE',
    '02': 'FEB',
    '03': 'MAR',
    '04': 'ABR',
    '05': 'MAY',
    '06': 'JUN',
    '07': 'JUL',
    '08': 'AGO',
    '09': 'SEP',
    '10': 'OCT',
    '11': 'NOV',
    '12': 'DIC',
  };

  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly alumnoService = inject(AlumnoService);
  private readonly escuelaService = inject(EscuelaService);
  private readonly nivelService = inject(NivelService);

  escuelas = signal<Escuela[]>([]);
  niveles = signal<Nivel[]>([]);
  arrastrando = false;
  guardando = false;
  guardandoCatalogo = false;
  error = '';
  modalMatriculaDuplicada = false;
  vigencia = ''; // Formato del input type="month": 'YYYY-MM'
  mostrarNuevaEscuela = false;
  nuevaEscuela = { nombre: '', direccion: '' };

  nuevo: CreateAlumno = this.alumnoVacio();

  ngOnInit(): void {
    this.escuelaService.getAll().subscribe({
      next: escuelas => this.escuelas.set(escuelas),
      error: () => this.error = 'No se pudieron cargar las escuelas.'
    });
    this.nivelService.getAll().subscribe({
      next: niveles => this.niveles.set(niveles),
      error: () => this.error = 'No se pudieron cargar los niveles.'
    });
  }

  private alumnoVacio(): CreateAlumno {
    return {
      fotografia: '',
      nombre: '',
      apellido_paterno: '',
      apellido_materno: '',
      matricula: '',
      numero_emergencia: '',
      id_escuela: 0,
      id_nivel: 0
    };
  }

  formatearVigenciaAbreviada(valor: string | null | undefined): string {
    if (!valor) return '';
    const match = valor.trim().match(/^(\d{4})-(\d{2})/);
    if (!match) return valor.trim();
    const [, anio, mes] = match;
    const abreviatura = CrearAlumno.MESES_ABREVIADOS[mes];
    return abreviatura ? `${abreviatura} ${anio}` : `${mes}/${anio}`;
  }

  guardar(): void {
    if (this.guardando) return;
    const idEscuela = Number(this.nuevo.id_escuela);
    const idNivel = Number(this.nuevo.id_nivel);
    const nombre = this.nuevo.nombre.trim();
    const apellidoPaterno = this.nuevo.apellido_paterno.trim();
    const matricula = this.nuevo.matricula.trim();
    const numeroEmergencia = this.nuevo.numero_emergencia.replace(/\D/g, '').slice(0, 10);

    if (
      !nombre ||
      !apellidoPaterno ||
      !matricula ||
      !numeroEmergencia ||
      !Number.isFinite(idEscuela) || idEscuela <= 0 ||
      !Number.isFinite(idNivel) || idNivel <= 0
    ) {
      this.error = 'Completa los campos obligatorios.';
      this.cdr.detectChanges();
      return;
    }

    if (!/^\d{10}$/.test(numeroEmergencia)) {
      this.error = 'El teléfono de emergencia debe tener exactamente 10 dígitos.';
      this.cdr.detectChanges();
      return;
    }

    this.guardando = true;
    this.error = '';

    const vigenciaMesAnio = this.vigencia.trim(); // 'YYYY-MM' o ''
    const vigenciaAbreviada = this.formatearVigenciaAbreviada(vigenciaMesAnio); // 'JUL 2027' o ''

    const alumno: CreateAlumno = {
      ...this.nuevo,
      fotografia: this.nombreArchivoFotografia || 'sin_foto.jpg',
      vigencia: vigenciaMesAnio || null,
      nombre,
      apellido_paterno: apellidoPaterno,
      apellido_materno: this.nuevo.apellido_materno.trim(),
      matricula,
      numero_emergencia: numeroEmergencia,
      id_escuela: idEscuela,
      id_nivel: idNivel
    };

    this.alumnoService.create(alumno).pipe(timeout(20000)).subscribe({
      next: alumnoCreado => {
        const nivel = this.niveles().find(item => item.id_nivel === alumnoCreado.id_nivel);
        const fotoPreview = this.fotoVistaPrevia();
        if (fotoPreview) {
          try {
            localStorage.setItem(`ives_alumno_foto_${alumnoCreado.id_alumno}`, fotoPreview);
          } catch {
            // La vista previa seguirá disponible mediante el estado de navegación.
          }
        }
        this.router.navigate(
          ['/credencial', alumnoCreado.matricula],
          {
            state: {
              vigencia: vigenciaMesAnio,
              vigenciaFormateada: vigenciaAbreviada,
              vigenciaAbreviada,
              alumno: alumnoCreado,
              nivel
            }
          }
        );
      },
      error: err => {
        if (this.esMatriculaDuplicada(err)) {
          this.modalMatriculaDuplicada = true;
          this.error = '';
        } else {
          this.error = this.mensajeError(err, 'No se pudo guardar el alumno.');
        }
        this.guardando = false;
        this.cdr.detectChanges();
      }
    });
  }

  cerrarModalMatriculaDuplicada(): void {
    this.modalMatriculaDuplicada = false;
    this.cdr.detectChanges();
  }

  private esMatriculaDuplicada(error: HttpErrorResponse): boolean {
    if (error.status === 409) return true;

    const detalle = typeof error.error === 'string'
      ? error.error
      : JSON.stringify(error.error ?? '');
    const texto = detalle.toLowerCase();
    return texto.includes('duplicate') ||
      texto.includes('duplicad') ||
      texto.includes('ya existe') ||
      (texto.includes('matricula') && (
        texto.includes('unique') ||
        texto.includes('uso') ||
        texto.includes('registrad')
      ));
  }

  crearEscuela(): void {
    if (this.guardandoCatalogo) return;
    const nombre = this.nuevaEscuela.nombre.trim();
    const direccion = this.nuevaEscuela.direccion.trim();
    if (!nombre || !direccion) {
      this.error = 'Indica el nombre y la dirección de la escuela.';
      this.cdr.detectChanges();
      return;
    }

    this.guardandoCatalogo = true;
    this.error = '';
    this.escuelaService.create({ nombre, direccion }).pipe(timeout(20000)).subscribe({
      next: escuela => {
        this.nuevo.id_escuela = Number(escuela.id_escuela);
        this.escuelas.update(actual => [
          ...actual.filter(item => item.id_escuela !== escuela.id_escuela),
          escuela
        ]);
        this.nuevaEscuela = { nombre: '', direccion: '' };
        this.mostrarNuevaEscuela = false;
        this.guardandoCatalogo = false;
        this.cdr.detectChanges();
      },
      error: err => {
        this.error = this.mensajeError(err, 'No se pudo crear la escuela.');
        this.guardandoCatalogo = false;
        this.cdr.detectChanges();
      }
    });
  }

  cancelarNuevaEscuela(): void {
    if (this.guardandoCatalogo) return;
    this.mostrarNuevaEscuela = false;
    this.nuevaEscuela = { nombre: '', direccion: '' };
  }

  private mensajeError(error: HttpErrorResponse, mensaje: string): string {
    const detalle = typeof error.error === 'string'
      ? error.error
      : error.error?.message ?? JSON.stringify(error.error);
    return detalle && detalle !== '{}' && detalle !== 'null'
      ? `${mensaje} Detalle: ${detalle}`
      : mensaje;
  }

  quitarFoto(): void {
    this.nuevo.fotografia = '';
    this.nombreArchivoFotografia = '';
    this.fotoVistaPrevia.set('');
  }

  private nombreArchivoFotografia = '';
  fotoVistaPrevia = signal('');

  seleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (archivo) this.leerArchivo(archivo);
    input.value = '';
  }

  alArrastrar(event: DragEvent): void {
    event.preventDefault();
    this.arrastrando = true;
  }

  alSalir(event: DragEvent): void {
    event.preventDefault();
    this.arrastrando = false;
  }

  alSoltar(event: DragEvent): void {
    event.preventDefault();
    this.arrastrando = false;
    const archivo = event.dataTransfer?.files?.[0];
    if (archivo) this.leerArchivo(archivo);
  }

  private leerArchivo(archivo: File): void {
    if (!['image/jpeg', 'image/png'].includes(archivo.type)) {
      this.error = 'Solo se permiten imágenes JPG y PNG.';
      this.cdr.detectChanges();
      return;
    }

    const lector = new FileReader();
    lector.onload = () => {
      if (typeof lector.result === 'string') {
        this.fotoVistaPrevia.set(lector.result);
        this.nombreArchivoFotografia = archivo.name.slice(0, 50);
        this.error = '';
        this.cdr.detectChanges();
      }
    };
    lector.onerror = () => {
      this.error = 'No se pudo leer la fotografía seleccionada.';
      this.cdr.detectChanges();
    };
    lector.readAsDataURL(archivo);
  }
}