import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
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

  niveles: Nivel[] = [];
  mostrarModalAgregar = false;
  editando: Nivel | null = null;
  nuevoNivel: CreateNivel = this.nivelVacio();
  error = '';

  ngOnInit(): void {
    this.cargarNiveles();
  }

  private cargarNiveles(): void {
    this.nivelService.getAll().subscribe({
      next: niveles => this.niveles = niveles,
      error: () => this.error = 'No se pudieron cargar los niveles.'
    });
  }

  private nivelVacio(): CreateNivel {
    return { nombre: '', abreviatura: '', rvoe: '' };
  }

  crearNivel(): void {
    this.editando = null;
    this.nuevoNivel = this.nivelVacio();
    this.error = '';
    this.mostrarModalAgregar = true;
  }

  editar(nivel: Nivel): void {
    this.editando = nivel;
    this.nuevoNivel = {
      nombre: nivel.nombre,
      abreviatura: nivel.abreviatura,
      rvoe: nivel.rvoe
    };
    this.error = '';
    this.mostrarModalAgregar = true;
  }

  cerrarModal(): void {
    this.mostrarModalAgregar = false;
  }

  guardarNivel(): void {
    if (
      !this.nuevoNivel.nombre.trim() ||
      !this.nuevoNivel.abreviatura.trim() ||
      !this.nuevoNivel.rvoe.trim()
    ) {
      this.error = 'Completa todos los campos.';
      return;
    }

    this.error = '';
    if (this.editando) {
      this.nivelService.update(this.editando.id_nivel, this.nuevoNivel).subscribe({
        next: () => {
          this.cargarNiveles();
          this.cerrarModal();
        },
        error: () => this.error = 'No se pudo actualizar el nivel.'
      });
      return;
    }

    this.nivelService.create(this.nuevoNivel).subscribe({
      next: nivel => {
        this.niveles = [...this.niveles, nivel];
        this.cerrarModal();
      },
      error: () => this.error = 'No se pudo crear el nivel.'
    });
  }

  eliminar(nivel: Nivel): void {
    if (!confirm(`¿Eliminar el nivel "${nivel.nombre}"?`)) return;
    this.error = '';
    this.nivelService.delete(nivel.id_nivel).subscribe({
      next: () => this.niveles = this.niveles.filter(item => item.id_nivel !== nivel.id_nivel),
      error: () => this.error = 'No se pudo eliminar el nivel.'
    });
  }
}
