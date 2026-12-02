import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Alumno } from '../../models/alumno';
import { AlumnoService } from '../../services/alumno.service';

@Component({
  selector: 'app-gestion-credenciales',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './gestion-credenciales.html',
  styleUrl: './gestion-credenciales.css'
})
export class GestionCredenciales implements OnInit {
  private readonly router = inject(Router);
  private readonly alumnoService = inject(AlumnoService);

  listaAlumno: Alumno[] = [];
  filtro = '';
  cargando = false;
  error = '';

  ngOnInit(): void {
    this.cargando = true;
    this.alumnoService.getAll().subscribe({
      next: alumnos => {
        this.listaAlumno = alumnos;
        this.cargando = false;
      },
      error: () => {
        this.error = 'No se pudieron cargar los alumnos.';
        this.cargando = false;
      }
    });
  }

  get alumnosFiltrados(): Alumno[] {
    const texto = this.filtro.trim().toLowerCase();
    return this.listaAlumno.filter(alumno =>
      this.nombreCompleto(alumno).toLowerCase().includes(texto) ||
      alumno.matricula.toLowerCase().includes(texto)
    );
  }

  nombreCompleto(alumno: Alumno): string {
    return alumno.nombre_completo?.trim() ||
      `${alumno.nombre} ${alumno.apellido_paterno} ${alumno.apellido_materno}`.replace(/\s+/g, ' ').trim();
  }

  verDetalle(alumno: Alumno): void {
    this.router.navigate(['/credencial', alumno.matricula]);
  }

  editar(alumno: Alumno): void {
    this.router.navigate(['/editaralumno', alumno.matricula]);
  }

  eliminar(alumno: Alumno): void {
    if (!confirm(`¿Eliminar al alumno ${this.nombreCompleto(alumno)}?`)) return;
    this.error = '';
    this.alumnoService.delete(alumno.id_alumno).subscribe({
      next: () => this.listaAlumno = this.listaAlumno.filter(item => item.id_alumno !== alumno.id_alumno),
      error: () => this.error = 'No se pudo eliminar el alumno.'
    });
  }
}
