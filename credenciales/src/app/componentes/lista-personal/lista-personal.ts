import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { timeout } from 'rxjs/operators';
import { Personal } from '../../models/personal.model';
import { PersonalService } from '../../services/personal.service';
import { MenuModulos } from '../menu-modulos/menu-modulos';

@Component({
  selector: 'app-lista-personal',
  standalone: true,
  imports: [FormsModule, RouterLink, MenuModulos],
  templateUrl: './lista-personal.html',
  styleUrl: './lista-personal.css'
})
export class ListaPersonal implements OnInit {
  private readonly router = inject(Router);
  private readonly personalService = inject(PersonalService);

  personalLista = signal<Personal[]>([]);
  cargando = signal(false);
  error = signal('');
  filtroTexto = '';

  get filaFiltrada(): Personal[] {
    const lista = Array.isArray(this.personalLista()) ? this.personalLista() : [];
    const texto = this.filtroTexto.trim().toLocaleLowerCase();

    return lista.filter(personal => {
      const nombre = (personal.nombre ?? '').toLocaleLowerCase();
      const clave = (personal.clave ?? '').toLocaleLowerCase();
      const numEmpleado = (personal.num_empleado ?? '').toLocaleLowerCase();
      const puesto = (personal.puesto ?? '').toLocaleLowerCase();

      return (
        !texto ||
        nombre.includes(texto) ||
        clave.includes(texto) ||
        numEmpleado.includes(texto) ||
        puesto.includes(texto)
      );
    });
  }

  ngOnInit(): void {
    this.cargarPersonal();
  }

  verCredencial(personal: Personal): void {
    this.router.navigate(['/personal/credencial', personal.id_personal], {
      queryParams: { orientacion: 'VERTICAL' },
      state: { orientacion: 'VERTICAL' }
    });
  }

  private cargarPersonal(): void {
    this.cargando.set(true);
    this.error.set('');
    this.personalService
      .getAll()
      .pipe(timeout(20000))
      .subscribe({
        next: (respuesta: unknown) => {
          this.personalLista.set(this.extraerLista<Personal>(respuesta));
          this.cargando.set(false);
        },
        error: (err: unknown) => {
          this.error.set(this.formatearError(err, 'No se pudo cargar el personal.'));
          this.cargando.set(false);
        }
      });
  }

  private extraerLista<T>(respuesta: unknown): T[] {
    if (Array.isArray(respuesta)) return respuesta as T[];
    if (respuesta && typeof respuesta === 'object') {
      const obj = respuesta as Record<string, unknown>;
      for (const clave of ['data', 'personal', 'rows', 'resultados', 'items']) {
        if (Array.isArray(obj[clave])) return obj[clave] as T[];
      }
      const primerArreglo = Object.values(obj).find(Array.isArray);
      if (primerArreglo) return primerArreglo as T[];
    }
    return [];
  }

  private formatearError(err: unknown, respaldo: string): string {
    if (err instanceof HttpErrorResponse) {
      return `Error ${err.status} al consultar ${err.url ?? 'el servidor'}: ${err.statusText || respaldo}`;
    }
    return err instanceof Error ? err.message : respaldo;
  }
}