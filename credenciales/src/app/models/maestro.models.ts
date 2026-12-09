export interface Maestro {
  id_maestro: number;
  clave: string;
  num_empleado: string;
  nombre: string;
  cedula_fiscal?: string | null;
  puesto?: string | null;
  especialidad?: string | null;
  sede?: string | null;
  nivel?: string | null;
  fotografia?: string | null;
  telefono_emergencia?: string | null;
  activo: boolean;
}

export type CreateMaestro = Omit<Maestro, 'id_maestro'>;