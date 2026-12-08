import { Component } from '@angular/core';
import { ListaPersonal } from '../lista-personal/lista-personal';

@Component({
  selector: 'app-lista-maestros',
  standalone: true,
  imports: [ListaPersonal],
  templateUrl: './lista-maestros.html',
  styleUrl: './lista-maestros.css'
})
export class ListaMaestros {}
