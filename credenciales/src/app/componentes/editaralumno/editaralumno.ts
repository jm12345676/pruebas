import { ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Alumno, CreateAlumno } from '../../models/alumno';
import { Escuela } from '../../models/escuela';
import { Nivel } from '../../models/nivel';
import { AlumnoService } from '../../services/alumno.service';
import { EscuelaService } from '../../services/escuela.service';
import { NivelService } from '../../services/nivel.service';
import { timeout } from 'rxjs/operators';

@Component({
  selector: 'app-editaralumno',
  imports: [FormsModule, RouterLink],
  templateUrl: './editaralumno.html',
  styleUrl: './editaralumno.css',
})
export class EditarAlumno implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly alumnoService = inject(AlumnoService);
  private readonly escuelaService = inject(EscuelaService);
  private readonly nivelService = inject(NivelService);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  alumnoId: number | null = null;
  nuevo: CreateAlumno | null = null;
  escuelas: Escuela[] = [];
  niveles: Nivel[] = [];
  guardando = false;
  guardandoCatalogo = false;
  error = '';
  vigencia = '';
  fotoVistaPrevia = signal('');
  private nombreArchivoFotografia = '';
  mostrarNuevaEscuela = false;
  nuevaEscuela = { nombre: '', direccion: '' };

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.error = 'No se indicó un ID válido para el alumno.';
      return;
    }

    this.alumnoService.getById(id).pipe(timeout(20000)).subscribe({
      next: alumno => {
        this.cargarAlumno(alumno);
        this.changeDetectorRef.markForCheck();
      },
      error: err => {
        this.error = err.status === 404
          ? 'No se encontró el alumno.'
          : 'No se pudo cargar el alumno.';
        this.changeDetectorRef.markForCheck();
      }
    });

    this.escuelaService.getAll().pipe(timeout(20000)).subscribe({
      next: escuelas => {
        this.escuelas = escuelas;
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar las escuelas.';
        this.changeDetectorRef.markForCheck();
      }
    });
    this.nivelService.getAll().pipe(timeout(20000)).subscribe({
      next: niveles => {
        this.niveles = niveles;
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar los niveles.';
        this.changeDetectorRef.markForCheck();
      }
    });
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
    this.vigencia = alumno.vigencia ?? '';
    this.fotoVistaPrevia.set(esDataUrl ? fotografia : '');
  }

  guardar(): void {
    if (this.guardando || !this.nuevo || this.alumnoId === null) return;
    const idEscuela = Number(this.nuevo.id_escuela);
    const idNivel = Number(this.nuevo.id_nivel);
    if (
      !this.nuevo.nombre.trim() ||
      !this.nuevo.apellido_paterno.trim() ||
      !this.nuevo.numero_emergencia.trim() ||
      !Number.isFinite(idEscuela) || idEscuela <= 0 ||
      !Number.isFinite(idNivel) || idNivel <= 0
    ) {
      this.error = 'Completa los campos obligatorios.';
      return;
    }

    this.guardando = true;
    this.error = '';
    const fotoGuardada = this.fotoVistaPrevia()
      || (this.nuevo.fotografia && this.nuevo.fotografia !== 'sin_foto.jpg'
        ? this.nuevo.fotografia
        : 'sin_foto.jpg');
    const alumno: CreateAlumno = {
      ...this.nuevo,
      fotografia: fotoGuardada,
      vigencia: this.vigencia || null,
      nombre: this.nuevo.nombre.trim(),
      apellido_paterno: this.nuevo.apellido_paterno.trim(),
      apellido_materno: this.nuevo.apellido_materno.trim(),
      matricula: this.nuevo.matricula.trim(),
      numero_emergencia: this.nuevo.numero_emergencia.trim(),
      id_escuela: idEscuela,
      id_nivel: idNivel
    };
    this.alumnoService.update(this.alumnoId, alumno).pipe(timeout(20000)).subscribe({
      next: () => {
        if (this.fotoVistaPrevia()) {
          try {
            localStorage.setItem(`ives_alumno_foto_${this.alumnoId}`, this.fotoVistaPrevia());
          } catch {
            // La vista previa persistirá mientras esté disponible en el navegador.
          }
        } else if (fotoGuardada === 'sin_foto.jpg') {
          try {
            localStorage.removeItem(`ives_alumno_foto_${this.alumnoId}`);
          } catch {
            // No hay datos persistidos que eliminar.
          }
        }
        this.router.navigate(['/inicio']);
      },
      error: err => {
        this.error = this.mensajeError(err, 'No se pudieron guardar los cambios.');
        this.guardando = false;
        this.changeDetectorRef.markForCheck();
      }
    });
  }

  crearEscuela(): void {
    if (this.guardandoCatalogo) return;
    const nombre = this.nuevaEscuela.nombre.trim();
    const direccion = this.nuevaEscuela.direccion.trim();
    if (!nombre || !direccion) {
      this.error = 'Indica el nombre y la dirección de la escuela.';
      return;
    }

    this.guardandoCatalogo = true;
    this.error = '';
    this.escuelaService.create({ nombre, direccion }).pipe(timeout(20000)).subscribe({
      next: escuela => {
        this.nuevo!.id_escuela = Number(escuela.id_escuela);
        this.escuelas = [...this.escuelas.filter(item => item.id_escuela !== escuela.id_escuela), escuela];
        this.nuevaEscuela = { nombre: '', direccion: '' };
        this.mostrarNuevaEscuela = false;
        this.guardandoCatalogo = false;
        this.changeDetectorRef.markForCheck();
        this.escuelaService.getAll().pipe(timeout(20000)).subscribe({
          next: escuelas => {
            this.escuelas = escuelas;
            if (this.nuevo) this.nuevo.id_escuela = Number(escuela.id_escuela);
            this.changeDetectorRef.markForCheck();
          },
          error: err => {
            this.error = this.mensajeError(err, 'La escuela se creó, pero no se pudo actualizar la lista.');
            this.changeDetectorRef.markForCheck();
          }
        });
      },
      error: err => {
        this.error = this.mensajeError(err, 'No se pudo crear la escuela.');
        this.guardandoCatalogo = false;
        this.changeDetectorRef.markForCheck();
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
      return;
    }

    const lector = new FileReader();
    lector.onload = () => {
      if (this.nuevo) {
        if (typeof lector.result === 'string') {
          this.nombreArchivoFotografia = archivo.name.slice(0, 50);
          this.nuevo.fotografia = lector.result;
          this.fotoVistaPrevia.set(lector.result);
          this.error = '';
        }
      }
    };
    lector.onerror = () => {
      this.error = 'No se pudo leer la fotografía seleccionada.';
      this.changeDetectorRef.markForCheck();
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
