import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Alumno, CreateAlumno } from '../models/alumno';

@Injectable({ providedIn: 'root' })
export class AlumnoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/Alumnos`;

  getAll(): Observable<Alumno[]> {
    return this.http.get<Alumno[]>(this.url);
  }

  getById(id: number): Observable<Alumno> {
    return this.http.get<Alumno>(`${this.url}/${id}`);
  }

  create(alumno: CreateAlumno): Observable<Alumno> {
    return this.http.post<Alumno>(this.url, alumno);
  }

  update(id: number, alumno: CreateAlumno): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, alumno);
  }

  darDeBaja(id: number, motivo: string): Observable<Alumno> {
    return this.http.patch<Alumno>(`${this.url}/${id}/baja`, { motivo_baja: motivo });
  }

  reactivar(id: number): Observable<Alumno> {
    return this.http.patch<Alumno>(`${this.url}/${id}/reactivar`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /** Redimensiona y comprime la foto para que siempre quepa en localStorage sin perder nitidez */
  procesarArchivoFoto(archivo: File): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!['image/jpeg', 'image/png'].includes(archivo.type)) {
        reject(new Error('Solo se permiten imágenes JPG y PNG.'));
        return;
      }

      const lector = new FileReader();
      lector.onload = () => {
        if (typeof lector.result !== 'string') {
          reject(new Error('No se pudo leer la fotografía seleccionada.'));
          return;
        }

        const img = new Image();
        img.onload = () => {
          const maxLado = 450;
          let w = img.width;
          let h = img.height;

          if (w > maxLado || h > maxLado) {
            const escala = maxLado / Math.max(w, h);
            w = Math.round(w * escala);
            h = Math.round(h * escala);
          }

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(lector.result as string);
            return;
          }

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => reject(new Error('El archivo seleccionado no es una imagen válida.'));
        img.src = lector.result;
      };
      lector.onerror = () => reject(new Error('No se pudo leer la fotografía seleccionada.'));
      lector.readAsDataURL(archivo);
    });
  }

  guardarFotoLocal(idAlumno: number | null | undefined, matricula: string | null | undefined, dataUrl: string): void {
    if (typeof localStorage === 'undefined' || !dataUrl) return;
    try {
      if (idAlumno) {
        localStorage.setItem(`ives_alumno_foto_${idAlumno}`, dataUrl);
      }
      const mat = (matricula ?? '').trim();
      if (mat) {
        localStorage.setItem(`ives_alumno_foto_mat_${mat}`, dataUrl);
      }
    } catch {
      // Si el navegador bloquea storage, se mantiene por estado de navegación
    }
  }

  obtenerFotoLocal(idAlumno?: number | null, matricula?: string | null): string {
    if (typeof localStorage === 'undefined') return '';
    try {
      if (idAlumno) {
        const porId = localStorage.getItem(`ives_alumno_foto_${idAlumno}`);
        if (porId) return porId;
      }
      const mat = (matricula ?? '').trim();
      if (mat) {
        const porMat = localStorage.getItem(`ives_alumno_foto_mat_${mat}`);
        if (porMat) return porMat;
      }
    } catch {
      return '';
    }
    return '';
  }

  eliminarFotoLocal(idAlumno?: number | null, matricula?: string | null): void {
    if (typeof localStorage === 'undefined') return;
    try {
      if (idAlumno) {
        localStorage.removeItem(`ives_alumno_foto_${idAlumno}`);
      }
      const mat = (matricula ?? '').trim();
      if (mat) {
        localStorage.removeItem(`ives_alumno_foto_mat_${mat}`);
      }
    } catch {
      // Ignorar errores de almacenamiento
    }
  }
}