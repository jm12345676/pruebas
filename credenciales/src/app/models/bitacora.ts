export interface Bitacora {
  id_consulta: number;
  fecha: string;
  id_alumno?: number;
  nombre_alumno?: string;
  id_personal?: number;
  nombre_personal?: string;
}

export interface BitacoraPersonal extends Bitacora {
  id_personal: number;
  nombre_personal: string;
}

export interface CreateBitacora {
  fecha: string;
  id_alumno: number;
}

export interface CreateBitacoraPersonal {
  id_personal: number;
  nombre_personal: string;
}
