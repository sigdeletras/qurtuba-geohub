/** Conversión de valores de atributos a texto plano (popup, etiquetas). */

export const MAX_CARACTERES_VALOR = 200;

function recortar(texto: string, completo = false): string {
  return !completo && texto.length > MAX_CARACTERES_VALOR
    ? `${texto.slice(0, MAX_CARACTERES_VALOR)}…`
    : texto;
}

/**
 * Deshace la envoltura `{"@type": "html", "value": "..."}` que dejan algunas
 * conversiones KML. MapLibre entrega los objetos como JSON; los datos originales
 * pueden traer la forma tipo Python con comillas simples.
 */
function desenvolverHtml(texto: string): string {
  const limpio = texto.trim();
  if (!limpio.startsWith("{")) return texto;
  try {
    const objeto = JSON.parse(limpio) as { "@type"?: unknown; value?: unknown };
    if (objeto["@type"] === "html" && typeof objeto.value === "string") {
      return objeto.value;
    }
  } catch {
    // No es JSON: se prueba la forma con comillas simples.
  }
  const envuelto = /^\{\s*'@type':\s*'html',\s*'value':\s*'([\s\S]*)'\s*\}$/.exec(
    limpio,
  );
  if (!envuelto) return texto;
  return (envuelto[1] ?? "").replace(/\\'/g, "'").replace(/\\n/g, "\n");
}

/**
 * Texto de un atributo. Si el valor es HTML (o su envoltura KML) se reduce a texto
 * plano; las URL y las imágenes se muestran como texto. `DOMParser` no ejecuta
 * scripts ni carga recursos. Devuelve "" si el valor queda vacío.
 */
export function textoAtributo(valor: unknown, completo = false): string {
  if (typeof valor !== "string") return formatearValor(valor, completo);
  const texto = desenvolverHtml(valor).trim();
  const envuelto = texto !== valor.trim();
  if (!/<[a-z][\s\S]*>/i.test(texto) || typeof DOMParser === "undefined") {
    return envuelto ? recortar(texto, completo) : formatearValor(valor, completo);
  }
  const documento = new DOMParser().parseFromString(
    texto.replace(/<br\s*\/?>/gi, "\n"),
    "text/html",
  );
  const plano = (documento.body.textContent ?? "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
  return recortar(plano, completo);
}

export function formatearValor(valor: unknown, completo = false): string {
  let texto: string;
  if (valor === null || valor === undefined || valor === "") {
    return "—";
  }
  if (typeof valor === "object") {
    try {
      texto = JSON.stringify(valor);
    } catch {
      texto = String(valor);
    }
  } else {
    texto = String(valor);
  }
  return recortar(texto, completo);
}
