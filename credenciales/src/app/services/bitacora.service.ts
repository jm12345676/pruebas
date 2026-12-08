import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Bitacora, BitacoraPersonal, CreateBitacora, CreateBitacoraPersonal } from '../models/bitacora';

@Injectable({ providedIn: 'root' })
export class BitacoraService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/Bitacoras`;
  private static readonly personalStorageKey = 'ives_bitacora_personal_v1';

  getAll(): Observable<Bitacora[]> {
    return this.http.get<Bitacora[]>(this.url);
  }

  getById(id: number): Observable<Bitacora> {
    return this.http.get<Bitacora>(`${this.url}/${id}`);
  }

  create(bitacora: CreateBitacora): Observable<Bitacora> {
    return this.http.post<Bitacora>(this.url, bitacora);
  }

  obtenerRegistrosPersonal(): BitacoraPersonal[] {
    return BitacoraService.leerRegistrosPersonal();
  }

  static registrarImpresionPersonal(registro: CreateBitacoraPersonal): void {
    if (typeof localStorage === 'undefined') {
      throw new Error('El almacenamiento local no está disponible.');
    }

    const registros = BitacoraService.leerRegistrosPersonal();
    const id_consulta = Math.min(0, ...registros.map(item => item.id_consulta)) - 1;
    const hoy = new Date();
    const fecha = [
      hoy.getFullYear(),
      String(hoy.getMonth() + 1).padStart(2, '0'),
      String(hoy.getDate()).padStart(2, '0')
    ].join('-');

    localStorage.setItem(BitacoraService.personalStorageKey, JSON.stringify([
      ...registros,
      { ...registro, id_consulta, fecha }
    ]));
  }

  eliminarRegistroPersonal(id_consulta: number): void {
    if (id_consulta >= 0) throw new Error('El identificador del registro local no es válido.');
    if (typeof localStorage === 'undefined') {
      throw new Error('El almacenamiento local no está disponible.');
    }
    const registros = this.obtenerRegistrosPersonal()
      .filter(registro => registro.id_consulta !== id_consulta);
    localStorage.setItem(BitacoraService.personalStorageKey, JSON.stringify(registros));
  }

  eliminarRegistrosPersonal(): void {
    if (typeof localStorage === 'undefined') {
      throw new Error('El almacenamiento local no está disponible.');
    }
    localStorage.removeItem(BitacoraService.personalStorageKey);
  }

  update(id: number, bitacora: CreateBitacora): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, bitacora);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  private static leerRegistrosPersonal(): BitacoraPersonal[] {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(BitacoraService.personalStorageKey);
    if (!raw) return [];

    const registros: unknown = JSON.parse(raw);
    if (!Array.isArray(registros) || !registros.every(BitacoraService.esRegistroPersonal)) {
      throw new Error('El historial local de personal tiene un formato inválido.');
    }
    return registros;
  }

  private static esRegistroPersonal(registro: unknown): registro is BitacoraPersonal {
    if (typeof registro !== 'object' || registro === null) return false;
    const dato = registro as Record<string, unknown>;
    return typeof dato['id_consulta'] === 'number' &&
      dato['id_consulta'] < 0 &&
      typeof dato['fecha'] === 'string' &&
      typeof dato['id_personal'] === 'number' &&
      typeof dato['nombre_personal'] === 'string';
  }
}
