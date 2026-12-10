import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { timeout } from 'rxjs/operators';
import { Maestro } from '../../models/maestro.model';
import { MaestroService } from '../../services/maestro.servicce';
import { MenuModulos } from '../menu-modulos/menu-modulos';

@Component({
  selector: 'app-lista-maestros',
  standalone: true,
  imports: [FormsModule, RouterLink, MenuModulos],
  templateUrl: './lista-maestros.html',
  styleUrl: './lista-maestros.css'
})
export class ListaMaestros implements OnInit {
  private readonly router = inject(Router);
  private readonly maestroService = inject(MaestroService);

  maestrosLista = signal<Maestro[]>([]);
  cargando = signal(false);
  error = signal('');
  filtroTexto = '';

  get filaFiltrada(): Maestro[] {
    const lista = Array.isArray(this.maestrosLista()) ? this.maestrosLista() : [];
    const texto = this.filtroTexto.trim().toLocaleLowerCase();

    return lista.filter(maestro => {
      const nombre = (maestro.nombre ?? '').toLocaleLowerCase();
      const clave = (maestro.clave ?? '').toLocaleLowerCase();
      const numEmpleado = (maestro.num_empleado ?? '').toLocaleLowerCase();
      const puesto = (maestro.puesto ?? '').toLocaleLowerCase();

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
    this.cargarMaestros();
  }

  verCredencial(maestro: Maestro): void {
    this.router.navigate(['/maestros/credencial', maestro.id_maestro], {
      queryParams: { orientacion: 'VERTICAL' },
      state: { orientacion: 'VERTICAL' }
    });
  }

  private cargarMaestros(): void {
    this.cargando.set(true);
    this.error.set('');
    this.maestroService
      .getAll()
      .pipe(timeout(20000))
      .subscribe({
        next: (respuesta: unknown) => {
          const crudos = this.extraerLista<Record<string, unknown>>(respuesta);
          const normalizados: Maestro[] = crudos.map((item, index) => ({
            id_maestro: Number(item['id_maestro'] ?? item['id'] ?? item['id_personal'] ?? index + 1),
            clave: String(item['clave'] ?? item['clave_maestro'] ?? item['matricula'] ?? ''),
            num_empleado: String(item['num_empleado'] ?? item['numero_empleado'] ?? item['no_empleado'] ?? ''),
            nombre: String(item['nombre'] ?? item['nombre_completo'] ?? ''),
            cedula_fiscal: String(item['cedula_fiscal'] ?? item['rfc'] ?? ''),
            puesto: String(item['puesto'] ?? item['categoria'] ?? ''),
            especialidad: String(item['especialidad'] ?? ''),
            departamento: String(item['departamento'] ?? item['academia'] ?? ''),
            sede: String(item['sede'] ?? ''),
            nivel: String(item['nivel'] ?? 'N/A'),
            fotografia: String(item['fotografia'] ?? 'sin_foto.jpg'),
            telefono_emergencia: String(item['telefono_emergencia'] ?? item['telefono'] ?? ''),
            activo: Boolean(item['activo'] ?? true)
          }));

          this.maestrosLista.set(normalizados);
          this.cargando.set(false);
        },
        error: (err: unknown) => {
          this.error.set(this.formatearError(err, 'No se pudieron cargar los maestros.'));
          this.cargando.set(false);
        }
      });
  }

  private extraerLista<T>(respuesta: unknown): T[] {
    if (Array.isArray(respuesta)) return respuesta as T[];
    if (respuesta && typeof respuesta === 'object') {
      const obj = respuesta as Record<string, unknown>;
      for (const clave of ['data', 'maestros', 'rows', 'resultados', 'items']) {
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