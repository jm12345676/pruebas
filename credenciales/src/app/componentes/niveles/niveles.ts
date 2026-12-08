import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { CreateNivel, Nivel } from '../../models/nivel';
import { NivelService } from '../../services/nivel.service';

@Component({
  selector: 'app-niveles',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './niveles.html',
  styleUrl: './niveles.css',
})
export class Niveles implements OnInit {
  private readonly nivelService = inject(NivelService);

  niveles = signal<Nivel[]>([]);
  mostrarModalAgregar = false;
  editando: Nivel | null = null;
  nuevoNivel: CreateNivel = this.nivelVacio();
  error = signal('');
  guardando = signal(false);
  eliminandoId = signal<number | null>(null);

  get puedeGuardar(): boolean {
    return Boolean(
      this.nuevoNivel.nombre.trim() &&
      this.nuevoNivel.abreviatura.trim() &&
      this.nuevoNivel.rvoe.trim()
    );
  }

  ngOnInit(): void {
    this.cargarNiveles();
  }

  private cargarNiveles(): void {
    this.nivelService.getAll().pipe(timeout(20000)).subscribe({
      next: niveles => this.niveles.set(niveles),
      error: () => this.error.set('No se pudieron cargar los niveles.')
    });
  }

  private nivelVacio(): CreateNivel {
    return { nombre: '', abreviatura: '', rvoe: '' };
  }

  crearNivel(): void {
    this.editando = null;
    this.nuevoNivel = this.nivelVacio();
    this.error.set('');
    this.mostrarModalAgregar = true;
  }

  editar(nivel: Nivel): void {
    this.editando = nivel;
    this.nuevoNivel = {
      nombre: nivel.nombre,
      abreviatura: nivel.abreviatura,
      rvoe: nivel.rvoe
    };
    this.error.set('');
    this.mostrarModalAgregar = true;
  }

  cerrarModal(): void {
    if (this.guardando()) return;
    this.mostrarModalAgregar = false;
  }

  guardarNivel(): void {
    if (!this.puedeGuardar || this.guardando()) return;
    this.error.set('');
    this.guardando.set(true);
    const nivel: CreateNivel = {
      nombre: this.nuevoNivel.nombre.trim(),
      abreviatura: this.nuevoNivel.abreviatura.trim(),
      rvoe: this.nuevoNivel.rvoe.trim()
    };

    const solicitud: Observable<unknown> = this.editando
      ? this.nivelService.update(this.editando.id_nivel, nivel)
      : this.nivelService.create(nivel);

    solicitud.pipe(timeout(20000)).subscribe({
      next: () => {
        this.guardando.set(false);
        this.mostrarModalAgregar = false;
        this.cargarNiveles();
      },
      error: () => {
        this.guardando.set(false);
        this.error.set('No se pudo guardar el nivel. Revisa la conexión con el servidor e inténtalo de nuevo.');
      }
    });
  }

  eliminar(nivel: Nivel): void {
    if (this.eliminandoId() !== null) return;
    if (!confirm(`¿Eliminar el nivel "${nivel.nombre}"?`)) return;
    this.error.set('');
    this.eliminandoId.set(nivel.id_nivel);
    this.nivelService.delete(nivel.id_nivel).pipe(timeout(20000)).subscribe({
      next: () => {
        this.niveles.update(items => items.filter(item => item.id_nivel !== nivel.id_nivel));
        this.eliminandoId.set(null);
      },
      error: () => {
        this.error.set('No se pudo eliminar el nivel.');
        this.eliminandoId.set(null);
      }
    });
  }
}
