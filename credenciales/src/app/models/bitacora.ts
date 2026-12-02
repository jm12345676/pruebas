export interface Bitacora {
  id_consulta: number;
  fecha: string;
  id_alumno: number;
  nombre_alumno?: string;
}

export type CreateBitacora = Omit<Bitacora, 'id_consulta' | 'nombre_alumno'>;
