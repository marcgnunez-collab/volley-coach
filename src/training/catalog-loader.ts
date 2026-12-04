/** V20.7.47 - Catálogo tipado, sin efectos de arranque.
 * Reutiliza el catálogo clásico ya disponible; el JSON se solicita solo si
 * no existe un catálogo clásico completo y válido. No lee datos del club.
 */
export const TRAINING_CATALOG_SCHEMA = 'vc-training-catalog/1' as const;
export const TRAINING_GROUP_COUNTS = {
 defaults:379,
 EJERCICIOS_PROPIOS_183:158,
 EJERCICIOS_PROPIOS_287_NUEVOS:215,
 LIMPIEZA_RECEPCION_V1:44,
 LIMPIEZA_COLOCACION_V1:22,
 LIMPIEZA_ATAQUE_V1:14,
 LIMPIEZA_DEFENSA_BLOQUEO_V1:14
} as const;
export type TrainingGroup = keyof typeof TRAINING_GROUP_COUNTS;
export type CatalogRecord = Record<string, unknown>;
export type TrainingCatalog = Record<TrainingGroup, CatalogRecord[]>;

const CATALOG_FILE = 'vc20742-training-catalog.json';
let pending: Promise<TrainingCatalog> | undefined;
function isRecord(value: unknown): value is CatalogRecord {
 return !!value && typeof value === 'object' && !Array.isArray(value);
}
function verify(value: unknown): TrainingCatalog {
 if (!isRecord(value) || value.schema !== TRAINING_CATALOG_SCHEMA || !isRecord(value.groups))
  throw new Error('Catálogo de entrenamientos: esquema incompatible');
 const groups = value.groups;
 const names = Object.keys(TRAINING_GROUP_COUNTS) as TrainingGroup[];
 if (Object.keys(groups).length !== names.length)
  throw new Error('Catálogo de entrenamientos: número de grupos incorrecto');
 for (const name of names) {
  const list = groups[name];
  if (!Array.isArray(list) || list.length !== TRAINING_GROUP_COUNTS[name] || !list.every(isRecord))
   throw new Error(`Catálogo de entrenamientos: grupo inválido (${name})`);
 }
 return groups as TrainingCatalog;
}
// These are classic-script lexical bindings, not Window properties.
// `typeof` guards the case where the old boot script is absent (ESM-only use).
declare const defaults: unknown;
declare const EJERCICIOS_PROPIOS_183: unknown;
declare const EJERCICIOS_PROPIOS_287_NUEVOS: unknown;
declare const LIMPIEZA_RECEPCION_V1: unknown;
declare const LIMPIEZA_COLOCACION_V1: unknown;
declare const LIMPIEZA_ATAQUE_V1: unknown;
declare const LIMPIEZA_DEFENSA_BLOQUEO_V1: unknown;
function readClassicCatalog(): TrainingCatalog | undefined {
 try {
  if (typeof defaults === 'undefined' || typeof EJERCICIOS_PROPIOS_183 === 'undefined' ||
      typeof EJERCICIOS_PROPIOS_287_NUEVOS === 'undefined' || typeof LIMPIEZA_RECEPCION_V1 === 'undefined' ||
      typeof LIMPIEZA_COLOCACION_V1 === 'undefined' || typeof LIMPIEZA_ATAQUE_V1 === 'undefined' ||
      typeof LIMPIEZA_DEFENSA_BLOQUEO_V1 === 'undefined') return undefined;
  // Clone before caching; no consumer can change the native boot arrays.
  return structuredClone(verify({schema:TRAINING_CATALOG_SCHEMA,groups:{defaults,
   EJERCICIOS_PROPIOS_183,EJERCICIOS_PROPIOS_287_NUEVOS,LIMPIEZA_RECEPCION_V1,
   LIMPIEZA_COLOCACION_V1,LIMPIEZA_ATAQUE_V1,LIMPIEZA_DEFENSA_BLOQUEO_V1}}));
 } catch { return undefined; }
}
async function readCatalog(): Promise<TrainingCatalog> {
 const classic=readClassicCatalog();
 if(classic) return classic;
 // Resolve against the application document (not the library bundle): Vite's
 // library mode may inline large URL assets, defeating on-demand loading.
 const base = typeof document === 'undefined' ? 'http://localhost/' : document.baseURI;
 const response = await fetch(new URL(CATALOG_FILE, base));
 if (!response.ok) throw new Error(`Catálogo de entrenamientos: HTTP ${response.status}`);
 return verify(await response.json() as unknown);
}
/** Retrasa la petición hasta el primer uso. Los errores permiten reintentar.
 * Devuelve una copia independiente para impedir que el llamador mutile la caché.
 */
function catalogSnapshot(): Promise<TrainingCatalog> {
 if (!pending) pending = readCatalog().catch(error => { pending = undefined; throw error; });
 return pending;
}
/** Warm the validated internal snapshot without copying all 846 records. */
export async function warmTrainingCatalog(): Promise<void> {
 await catalogSnapshot();
}
export async function loadTrainingCatalog(): Promise<TrainingCatalog> {
 return structuredClone(await catalogSnapshot());
}
/** Abre un solo conjunto sin exponer el objeto almacenado en caché. */
export async function loadTrainingGroup(name: TrainingGroup): Promise<CatalogRecord[]> {
 if (!Object.prototype.hasOwnProperty.call(TRAINING_GROUP_COUNTS, name))
  throw new Error(`Catálogo de entrenamientos: nombre inválido (${String(name)})`);
 const groups = await catalogSnapshot();
 return structuredClone(groups[name]);
}
