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
  eliminandoId = signal<number | null>(null);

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
        const combinados = [...registros, ...registrosPersonal];
        this.registros.set(this.ordenarPorMasReciente(combinados));
        if (errorPersonal) this.error.set(errorPersonal);
      },
      error: () => {
        this.registros.set(this.ordenarPorMasReciente(registrosPersonal));
        this.error.set(errorPersonal
          ? `${errorPersonal} No se pudo cargar la bitácora de alumnos.`
          : 'No se pudo cargar la bitácora.');
      }
    });
  }

  private ordenarPorMasReciente(lista: Bitacora[]): Bitacora[] {
    return [...lista].sort((a, b) => {
      const diffFecha = this.obtenerTimestamp(b.fecha) - this.obtenerTimestamp(a.fecha);
      if (diffFecha !== 0) return diffFecha;

      // Desempate si dos registros tienen exactamente la misma fecha/hora:
      if (a.id_consulta >= 0 && b.id_consulta >= 0) {
        return b.id_consulta - a.id_consulta; // Mayor ID = más reciente
      }
      if (a.id_consulta < 0 && b.id_consulta < 0) {
        return a.id_consulta - b.id_consulta; // ID más negativo (-Date.now() o secuencial) = más reciente
      }
      return 0;
    });
  }

  private obtenerTimestamp(fecha: unknown): number {
    if (!fecha) return 0;
    if (fecha instanceof Date) return fecha.getTime();

    const texto = String(fecha).trim();

    // Soporta formato DD/MM/YYYY con hora opcional (ej. "10/12/2026" o "10/12/2026, 09:50:00")
    const matchLatam = texto.match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?)?$/i
    );
    if (matchLatam) {
      const dia = Number(matchLatam[1]);
      const mes = Number(matchLatam[2]) - 1;
      const anio = Number(matchLatam[3]);
      let horas = Number(matchLatam[4] ?? 0);
      const minutos = Number(matchLatam[5] ?? 0);
      const segundos = Number(matchLatam[6] ?? 0);
      const periodo = matchLatam[7]?.toLowerCase().replace(/[\s.]/g, '');

      if (periodo === 'pm' && horas < 12) horas += 12;
      if (periodo === 'am' && horas === 12) horas = 0;

      return new Date(anio, mes, dia, horas, minutos, segundos).getTime();
    }

    // Soporta formato ISO o SQL (ej. "2026-12-10T09:50:00" o "2026-12-10 09:50:00")
    const normalizado = texto.includes(' ') && !texto.includes('T')
      ? texto.replace(' ', 'T')
      : texto;
    const timestamp = Date.parse(normalizado);
    return Number.isNaN(timestamp) ? 0 : timestamp;
  }

  borrarRegistro(id: number): void {
    if (this.eliminandoId() !== null || this.confirmando()) return;
    this.error.set('');
    this.eliminandoId.set(id);

    if (id < 0) {
      try {
        this.bitacoraService.eliminarRegistroPersonal(id);
        this.registros.update(items => items.filter(item => item.id_consulta !== id));
      } catch {
        this.error.set('No se pudo eliminar el registro local de personal.');
      } finally {
        this.eliminandoId.set(null);
      }
      return;
    }

    this.bitacoraService.delete(id).pipe(timeout(20000)).subscribe({
      next: () => {
        this.registros.update(items => items.filter(item => item.id_consulta !== id));
        this.eliminandoId.set(null);
      },
      error: () => {
        this.error.set('No se pudo eliminar el registro.');
        this.eliminandoId.set(null);
      }
    });
  }

  toggleConfirmacion(): void {
    if (this.confirmando() || this.eliminandoId() !== null) return;
    this.error.set('');
    this.mostrarConfirmacion.update(value => !value);
  }

  borrarTodos(): void {
    const registros = this.registros();
    if (registros.length === 0 || this.confirmando() || this.eliminandoId() !== null) {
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