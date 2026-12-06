export function renderApp(root: HTMLElement): void {
  const main = document.createElement("main");
  const heading = document.createElement("h1");
  const description = document.createElement("p");

  main.className = "landing";
  heading.textContent = "Qurtuba Geohub";
  description.textContent = "Plataforma en preparación.";
  main.append(heading, description);
  root.replaceChildren(main);
}
