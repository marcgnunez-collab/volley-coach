/** V20.7.42 - Catálogo tipado, sin efectos de arranque.
 * El motor clásico sigue utilizando su catálogo sincrónico hasta completar
 * la migración de recuperación/guardado. Esta API solo solicita el JSON
 * cuando un consumidor modular invoca loadTrainingCatalog().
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
async function readCatalog(): Promise<TrainingCatalog> {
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
export async function loadTrainingCatalog(): Promise<TrainingCatalog> {
 if (!pending) pending = readCatalog().catch(error => { pending = undefined; throw error; });
 return structuredClone(await pending);
}
/** Abre un solo conjunto sin exponer el objeto almacenado en caché. */
export async function loadTrainingGroup(name: TrainingGroup): Promise<CatalogRecord[]> {
 if (!Object.prototype.hasOwnProperty.call(TRAINING_GROUP_COUNTS, name))
  throw new Error(`Catálogo de entrenamientos: nombre inválido (${String(name)})`);
 const groups = await loadTrainingCatalog();
 return groups[name];
}
