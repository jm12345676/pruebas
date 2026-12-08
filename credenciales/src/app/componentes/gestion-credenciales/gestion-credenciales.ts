import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { timeout } from 'rxjs/operators';
import { Alumno, EstatusAlumno } from '../../models/alumno';
import { AlumnoService } from '../../services/alumno.service';
import { MenuModulos } from '../menu-modulos/menu-modulos';

type FiltroEstatus = 'Todos' | EstatusAlumno;

@Component({
  selector: 'app-gestion-credenciales',
  standalone: true,
  imports: [RouterLink, FormsModule, MenuModulos],
  templateUrl: './gestion-credenciales.html',
  styleUrl: './gestion-credenciales.css'
})
export class GestionCredenciales implements OnInit {
  private readonly router = inject(Router);
  private readonly alumnoService = inject(AlumnoService);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  listaAlumno: Alumno[] = [];
  filtro = '';
  cargando = false;
  error = '';
  estados: readonly FiltroEstatus[] = ['Todos', 'Activo', 'Baja'];
  filtroStatus: FiltroEstatus = 'Todos';
  motivos = [
    'Baja voluntaria',
    'Baja académica',
    'Falta de pago',
    'Cambio de escuela',
    'Otro',
  ];
  alumnoBaja: Alumno | null = null;
  alumnoCredencialBaja: Alumno | null = null;
  motivoBaja = '';
  actualizandoId: number | null = null;

  ngOnInit(): void {
    this.cargando = true;
    this.alumnoService.getAll().pipe(timeout(20000)).subscribe({
      next: alumnos => {
        this.listaAlumno = alumnos;
        this.cargando = false;
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar los alumnos.';
        this.cargando = false;
        this.changeDetectorRef.markForCheck();
      }
    });
  }

  get alumnosFiltrados(): Alumno[] {
    const texto = this.filtro.trim().toLowerCase();
    return this.listaAlumno.filter(alumno =>
      (this.filtroStatus === 'Todos' || (alumno.estatus ?? 'Activo') === this.filtroStatus) &&
      (
        this.nombreCompleto(alumno).toLowerCase().includes(texto) ||
        alumno.matricula.toLowerCase().includes(texto)
      )
    );
  }

  nombreCompleto(alumno: Alumno): string {
    return alumno.nombre_completo?.trim() ||
      `${alumno.nombre} ${alumno.apellido_paterno} ${alumno.apellido_materno}`.replace(/\s+/g, ' ').trim();
  }

  verDetalle(alumno: Alumno): void {
    if (alumno.estatus === 'Baja') {
      this.alumnoCredencialBaja = alumno;
      return;
    }

    this.router.navigate(['/credencial', alumno.matricula], { state: { alumno } });
  }

  cerrarAdvertenciaCredencial(): void {
    this.alumnoCredencialBaja = null;
  }

  editar(alumno: Alumno): void {
    this.router.navigate(['/editaralumno', alumno.id_alumno]);
  }

  abrirBaja(alumno: Alumno): void {
    this.alumnoBaja = alumno;
    this.motivoBaja = '';
    this.error = '';
  }

  cerrarBaja(): void {
    if (this.actualizandoId !== null) return;
    this.alumnoBaja = null;
    this.motivoBaja = '';
  }

  confirmarBaja(): void {
    const alumno = this.alumnoBaja;
    if (!alumno || !this.motivoBaja || this.actualizandoId !== null) return;

    this.actualizandoId = alumno.id_alumno;
    this.error = '';
    this.alumnoService.darDeBaja(alumno.id_alumno, this.motivoBaja).pipe(timeout(20000)).subscribe({
      next: alumnoActualizado => {
        this.listaAlumno = this.listaAlumno.map(item =>
          item.id_alumno === alumnoActualizado.id_alumno ? alumnoActualizado : item
        );
        this.alumnoBaja = null;
        this.motivoBaja = '';
        this.actualizandoId = null;
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.error = 'No se pudo registrar la baja. Revisa la conexión con el servidor e inténtalo de nuevo.';
        this.actualizandoId = null;
        this.changeDetectorRef.markForCheck();
      }
    });
  }

  reactivar(alumno: Alumno): void {
    if (this.actualizandoId !== null) return;
    this.actualizandoId = alumno.id_alumno;
    this.error = '';
    this.alumnoService.reactivar(alumno.id_alumno).pipe(timeout(20000)).subscribe({
      next: alumnoActualizado => {
        this.listaAlumno = this.listaAlumno.map(item =>
          item.id_alumno === alumnoActualizado.id_alumno ? alumnoActualizado : item
        );
        this.actualizandoId = null;
        this.changeDetectorRef.markForCheck();
      },
      error: () => {
        this.error = 'No se pudo reactivar al alumno.';
        this.actualizandoId = null;
        this.changeDetectorRef.markForCheck();
      }
    });
  }
}
