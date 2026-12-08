import { ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { timeout } from 'rxjs/operators';
import { Alumno, CreateAlumno } from '../../models/alumno';
import { Escuela } from '../../models/escuela';
import { Nivel } from '../../models/nivel';
import { AlumnoService } from '../../services/alumno.service';
import { EscuelaService } from '../../services/escuela.service';
import { NivelService } from '../../services/nivel.service';

@Component({
  selector: 'app-editaralumno',
  imports: [FormsModule, RouterLink],
  templateUrl: './editaralumno.html',
  styleUrl: './editaralumno.css',
})
export class EditarAlumno implements OnInit {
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
  private readonly route = inject(ActivatedRoute);
  private readonly alumnoService = inject(AlumnoService);
  private readonly escuelaService = inject(EscuelaService);
  private readonly nivelService = inject(NivelService);
  private readonly cdr = inject(ChangeDetectorRef);

  alumnoId: number | null = null;
  nuevo: CreateAlumno | null = null;
  escuelas: Escuela[] = [];
  niveles: Nivel[] = [];
  guardando = false;
  guardandoCatalogo = false;
  error = '';
  vigencia = ''; // Formato del input type="month": 'YYYY-MM'
  fotoVistaPrevia = signal('');
  private nombreArchivoFotografia = '';
  mostrarNuevaEscuela = false;
  nuevaEscuela = { nombre: '', direccion: '' };

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.error = 'No se indicó un ID válido para el alumno.';
      this.cdr.detectChanges();
      return;
    }

    this.alumnoService.getById(id).pipe(timeout(20000)).subscribe({
      next: alumno => {
        this.cargarAlumno(alumno);
        this.cdr.detectChanges();
      },
      error: err => {
        this.error = err.status === 404
          ? 'No se encontró el alumno.'
          : 'No se pudo cargar el alumno.';
        this.cdr.detectChanges();
      }
    });

    this.escuelaService.getAll().pipe(timeout(20000)).subscribe({
      next: escuelas => {
        this.escuelas = escuelas;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'No se pudieron cargar las escuelas.';
        this.cdr.detectChanges();
      }
    });

    this.nivelService.getAll().pipe(timeout(20000)).subscribe({
      next: niveles => {
        this.niveles = niveles;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'No se pudieron cargar los niveles.';
        this.cdr.detectChanges();
      }
    });
  }

  formatearVigenciaAbreviada(valor: string | null | undefined): string {
    if (!valor) return '';
    const match = valor.trim().match(/^(\d{4})-(\d{2})/);
    if (!match) return valor.trim();
    const [, anio, mes] = match;
    const abreviatura = EditarAlumno.MESES_ABREVIADOS[mes];
    return abreviatura ? `${abreviatura} ${anio}` : `${mes}/${anio}`;
  }

  /** Normaliza 'YYYY-MM-DD' o 'YYYY-MM' a 'YYYY-MM' para input type="month" */
  private normalizarMesAnio(valor: string | null | undefined): string {
    if (!valor) return '';
    const limpio = valor.trim();
    const match = limpio.match(/^(\d{4}-\d{2})/);
    return match ? match[1] : limpio;
  }

  private cargarAlumno(alumno: Alumno): void {
    this.alumnoId = alumno.id_alumno;
    const fotografia = alumno.fotografia ?? '';
    const esDataUrl = fotografia.startsWith('data:');
    this.nombreArchivoFotografia = esDataUrl ? '' : fotografia.slice(0, 50);
    this.nuevo = {
      fotografia: esDataUrl ? '' : fotografia,
      nombre: alumno.nombre,
      apellido_paterno: alumno.apellido_paterno,
      apellido_materno: alumno.apellido_materno,
      matricula: alumno.matricula,
      numero_emergencia: alumno.numero_emergencia,
      id_escuela: alumno.id_escuela,
      id_nivel: alumno.id_nivel
    };
    this.vigencia = this.normalizarMesAnio(alumno.vigencia);

    if (esDataUrl) {
      this.fotoVistaPrevia.set(fotografia);
    } else {
      try {
        const guardada = localStorage.getItem(`ives_alumno_foto_${alumno.id_alumno}`);
        this.fotoVistaPrevia.set(guardada ?? '');
      } catch {
        this.fotoVistaPrevia.set('');
      }
    }
  }

  guardar(): void {
    if (this.guardando || !this.nuevo || this.alumnoId === null) return;
    const idEscuela = Number(this.nuevo.id_escuela);
    const idNivel = Number(this.nuevo.id_nivel);
    const nombre = this.nuevo.nombre.trim();
    const apellidoPaterno = this.nuevo.apellido_paterno.trim();
    const numeroEmergencia = this.nuevo.numero_emergencia.trim();
    if (
      !nombre ||
      !apellidoPaterno ||
      !numeroEmergencia ||
      !Number.isFinite(idEscuela) || idEscuela <= 0 ||
      !Number.isFinite(idNivel) || idNivel <= 0
    ) {
      this.error = 'Completa los campos obligatorios.';
      this.cdr.detectChanges();
      return;
    }

    this.guardando = true;
    this.error = '';

    const vigenciaMesAnio = this.normalizarMesAnio(this.vigencia);

    const alumno: CreateAlumno = {
      ...this.nuevo,
      fotografia: this.nombreArchivoFotografia || 'sin_foto.jpg',
      vigencia: vigenciaMesAnio || null,
      nombre,
      apellido_paterno: apellidoPaterno,
      apellido_materno: this.nuevo.apellido_materno.trim(),
      matricula: this.nuevo.matricula.trim(),
      numero_emergencia: numeroEmergencia,
      id_escuela: idEscuela,
      id_nivel: idNivel
    };

    this.alumnoService.update(this.alumnoId, alumno).pipe(timeout(20000)).subscribe({
      next: () => {
        const fotoPreview = this.fotoVistaPrevia();
        if (this.alumnoId !== null) {
          try {
            if (fotoPreview) {
              localStorage.setItem(`ives_alumno_foto_${this.alumnoId}`, fotoPreview);
            } else {
              localStorage.removeItem(`ives_alumno_foto_${this.alumnoId}`);
            }
          } catch {
            // Ignorar errores de almacenamiento local.
          }
        }
        this.router.navigate(['/inicio']);
      },
      error: err => {
        this.error = this.mensajeError(err, 'No se pudieron guardar los cambios.');
        this.guardando = false;
        this.cdr.detectChanges();
      }
    });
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
        if (this.nuevo) this.nuevo.id_escuela = Number(escuela.id_escuela);
        this.escuelas = [...this.escuelas.filter(item => item.id_escuela !== escuela.id_escuela), escuela];
        this.nuevaEscuela = { nombre: '', direccion: '' };
        this.mostrarNuevaEscuela = false;
        this.guardandoCatalogo = false;
        this.cdr.detectChanges();
        this.escuelaService.getAll().pipe(timeout(20000)).subscribe({
          next: escuelas => {
            this.escuelas = escuelas;
            if (this.nuevo) this.nuevo.id_escuela = Number(escuela.id_escuela);
            this.cdr.detectChanges();
          },
          error: err => {
            this.error = this.mensajeError(err, 'La escuela se creó, pero no se pudo actualizar la lista.');
            this.cdr.detectChanges();
          }
        });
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

  seleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo || !this.nuevo) return;

    if (!['image/jpeg', 'image/png'].includes(archivo.type)) {
      this.error = 'Solo se permiten imágenes JPG y PNG.';
      input.value = '';
      this.cdr.detectChanges();
      return;
    }

    const lector = new FileReader();
    lector.onload = () => {
      if (this.nuevo && typeof lector.result === 'string') {
        this.nombreArchivoFotografia = archivo.name.slice(0, 50);
        this.nuevo.fotografia = this.nombreArchivoFotografia;
        this.fotoVistaPrevia.set(lector.result);
        this.error = '';
        this.cdr.detectChanges();
      }
    };
    lector.onerror = () => {
      this.error = 'No se pudo leer la fotografía seleccionada.';
      this.cdr.detectChanges();
    };
    lector.readAsDataURL(archivo);
    input.value = '';
  }

  quitarFoto(): void {
    this.nombreArchivoFotografia = '';
    if (this.nuevo) this.nuevo.fotografia = '';
    this.fotoVistaPrevia.set('');
  }
}