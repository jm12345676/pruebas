import { Component, ElementRef, HostListener, ViewChild, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-menu-modulos',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './menu-modulos.html',
  styleUrl: './menu-modulos.css'
})
export class MenuModulos {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly router = inject(Router);

  @ViewChild('trigger') private trigger?: ElementRef<HTMLButtonElement>;

  readonly abierto = signal(false);

  get moduloActual(): string {
    if (this.router.url.startsWith('/maestros')) return 'Maestros';
    if (this.router.url.startsWith('/personal')) return 'Personal';
    return 'Alumnos';
  }

  alternar(): void {
    this.abierto.update(abierto => !abierto);
  }

  cerrar(): void {
    this.abierto.set(false);
  }

  @HostListener('document:click', ['$event'])
  cerrarAlHacerClickFuera(event: MouseEvent): void {
    if (!(event.target instanceof Node) || !this.elementRef.nativeElement.contains(event.target)) {
      this.cerrar();
    }
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (!this.abierto()) return;
    this.cerrar();
    this.trigger?.nativeElement.focus();
  }
}