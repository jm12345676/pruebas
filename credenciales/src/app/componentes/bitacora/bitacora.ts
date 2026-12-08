import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { Bitacora, BitacoraPersonal } from '../../models/bitacora';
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
    let registrosPersonal: BitacoraPersonal[] = [];
    let errorPersonal = '';
    try {
      registrosPersonal = this.bitacoraService.obtenerRegistrosPersonal();
    } catch {
      errorPersonal = 'No se pudieron leer los registros de personal guardados en este navegador.';
    }

    this.bitacoraService.getAll().subscribe({
      next: registros => {
        this.registros.set([...registros, ...registrosPersonal]);
        if (errorPersonal) this.error.set(errorPersonal);
      },
      error: () => {
        this.registros.set(registrosPersonal);
        this.error.set(errorPersonal
          ? `${errorPersonal} No se pudo cargar la bitácora de alumnos.`
          : 'No se pudo cargar la bitácora.');
      }
    });
  }

  borrarRegistro(id: number): void {
    if (id < 0) {
      this.error.set('');
      try {
        this.bitacoraService.eliminarRegistroPersonal(id);
        this.registros.update(items => items.filter(item => item.id_consulta !== id));
      } catch {
        this.error.set('No se pudo eliminar el registro local de personal.');
      }
      return;
    }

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
    const registrosServidor = registros.filter(registro => registro.id_consulta >= 0);
    if (registros.some(registro => registro.id_consulta < 0)) {
      try {
        this.bitacoraService.eliminarRegistrosPersonal();
      } catch {
        this.confirmando.set(false);
        this.error.set('No se pudieron eliminar los registros locales de personal.');
        return;
      }
    }

    if (registrosServidor.length === 0) {
      this.registros.set([]);
      this.confirmando.set(false);
      this.mostrarConfirmacion.set(false);
      return;
    }

    forkJoin(registrosServidor.map(registro => this.bitacoraService.delete(registro.id_consulta)))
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
