export interface Nivel {
  id_nivel: number;
  nombre: string;
  abreviatura: string;
  rvoe: string;
}

export type CreateNivel = Omit<Nivel, 'id_nivel'>;
