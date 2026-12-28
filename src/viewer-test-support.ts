import { getAplicacion, type Aplicacion } from "./viewer-apps";

/** Aplicaciones publicadas, para componer el visor en las pruebas. */
export const EXPLORADOR = getAplicacion("explorador") as Aplicacion;
export const GEMELO = getAplicacion("gemelo-urbano") as Aplicacion;
export const VISTA_AEREA = getAplicacion("vista-aerea-3d") as Aplicacion;
