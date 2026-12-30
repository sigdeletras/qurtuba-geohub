/**
 * Lleva el foco al control que abre un panel. Si ese control está dentro de un menú
 * desplegable cerrado no puede recibirlo, y el foco va al botón que abre el menú.
 */
export function enfocarControl(root: ParentNode, control: HTMLElement | null): void {
  const menuCerrado = control?.closest<HTMLElement>(".tool-group-panel[hidden]");
  const destino = menuCerrado
    ? root.querySelector<HTMLElement>(`[aria-controls="${menuCerrado.id}"]`)
    : control;
  destino?.focus();
}
