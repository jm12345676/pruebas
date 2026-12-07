import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { Bitacora } from '../../models/bitacora';
import { BitacoraService } from '../../services/bitacora.service';

@Component({
  selector: 'app-bitacora',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './bitacora.html',
  styleUrl: './bitacora.css'
})
export class BitacoraComponent implements OnInit {
  private readonly bitacoraService = inject(BitacoraService);

  registros = signal<Bitacora[]>([]);
  mostrarConfirmacion = signal(false);
  error = signal('');
  confirmando = signal(false);

  ngOnInit(): void {
    this.cargarRegistros();
  }

  private cargarRegistros(): void {
    this.bitacoraService.getAll().subscribe({
      next: registros => this.registros.set(registros),
      error: () => this.error.set('No se pudo cargar la bitácora.')
    });
  }

  borrarRegistro(id: number): void {
    this.error.set('');
    this.bitacoraService.delete(id).subscribe({
      next: () => this.registros.update(items => items.filter(item => item.id_consulta !== id)),
      error: () => this.error.set('No se pudo eliminar el registro.')
    });
  }

  toggleConfirmacion(): void {
    if (this.confirmando()) return;
    this.error.set('');
    this.mostrarConfirmacion.update(value => !value);
  }

  borrarTodos(): void {
    const registros = this.registros();
    if (registros.length === 0 || this.confirmando()) {
      this.mostrarConfirmacion.set(false);
      return;
    }

    this.error.set('');
    this.confirmando.set(true);
    forkJoin(registros.map(registro => this.bitacoraService.delete(registro.id_consulta)))
      .pipe(timeout(20000))
      .subscribe({
      next: () => {
        this.registros.set([]);
        this.confirmando.set(false);
        this.mostrarConfirmacion.set(false);
      },
      error: () => {
        this.confirmando.set(false);
        this.error.set('No se pudieron eliminar todos los registros. Se actualizará la lista para mostrar el estado actual.');
        this.cargarRegistros();
      }
    });
  }
}
