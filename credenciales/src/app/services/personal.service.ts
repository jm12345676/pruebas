import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { CreatePersonal, Personal } from '../models/personal.model';

@Injectable({
  providedIn: 'root'
})
export class PersonalService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Personal`;

  getAll(): Observable<Personal[]> {
    return this.http.get<Personal[]>(this.apiUrl).pipe(
      catchError(err => this.manejarError(err, 'No se pudo obtener la lista de personal.'))
    );
  }

  getById(id: number): Observable<Personal> {
    return this.http.get<Personal>(`${this.apiUrl}/${id}`).pipe(
      catchError(err => this.manejarError(err, 'No se encontró el registro de personal.'))
    );
  }

  create(nuevo: CreatePersonal): Observable<Personal> {
    return this.http.post<Personal>(this.apiUrl, nuevo).pipe(
      catchError(err => this.manejarError(err, 'No se pudo guardar el registro de personal.'))
    );
  }

  update(id: number, cambios: CreatePersonal): Observable<Personal> {
    const payload: Personal = { ...cambios, id_personal: id };
    return this.http.put<Personal | null>(`${this.apiUrl}/${id}`, payload).pipe(
      map(respuesta => respuesta ?? payload),
      catchError(err => this.manejarError(err, 'No se pudo actualizar el registro.'))
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      catchError(err => this.manejarError(err, 'No se pudo eliminar el registro.'))
    );
  }

  private manejarError(error: HttpErrorResponse, mensajePorDefecto: string): Observable<never> {
    if (error.status === 0) {
      return throwError(() => new Error('Sin conexión con el servidor. Verifica que el backend esté encendido.'));
    }

    const detalleBackend = this.extraerDetalle(error.error);

    return throwError(() => new Error(detalleBackend || `${mensajePorDefecto} (HTTP ${error.status})`));
  }

  private extraerDetalle(respuesta: unknown): string | undefined {
    if (typeof respuesta === 'string') return respuesta.trim() || undefined;
    if (!respuesta || typeof respuesta !== 'object' || Array.isArray(respuesta)) return undefined;

    const cuerpo = respuesta as Record<string, unknown>;
    const errores = cuerpo['errors'];
    if (errores && typeof errores === 'object' && !Array.isArray(errores)) {
      const mensajes = Object.entries(errores as Record<string, unknown>).flatMap(([campo, valor]) => {
        const detalles = Array.isArray(valor) ? valor : [valor];
        return detalles
          .filter((detalle): detalle is string => typeof detalle === 'string' && Boolean(detalle.trim()))
          .map(detalle => `${campo}: ${detalle.trim()}`);
      });
      if (mensajes.length) return mensajes.join(' ');
    }

    for (const propiedad of ['detail', 'message', 'title']) {
      const detalle = cuerpo[propiedad];
      if (typeof detalle === 'string' && detalle.trim()) return detalle.trim();
    }

    return undefined;
  }
}