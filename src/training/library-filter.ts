/** V20.7.44 · Pure training-library filtering. No storage, DOM or network. */
export interface TrainingExerciseFilterRow {
 readonly nombre?:unknown;
 readonly descripcion?:unknown;
 readonly objetivo?:unknown;
 readonly escuela?:unknown;
 readonly nivel?:unknown;
 readonly tipo?:unknown;
 readonly material?:unknown;
 readonly favorito?:unknown;
}
export interface TrainingLibraryFilter {
 readonly query:string;
 readonly school:string;
 readonly fundamentals:readonly string[];
 readonly level:string;
 readonly type:string;
 readonly favorites:string;
 readonly sectionActive:boolean;
}
export function filterTrainingLibrary<T extends TrainingExerciseFilterRow>(
 exercises:readonly T[], filters:TrainingLibraryFilter,
 fundamentals:(exercise:T)=>readonly string[],
 inSection:(exercise:T)=>boolean
):T[]{
 const {query,school,level,type,favorites,sectionActive}=filters;
 const required=filters.fundamentals;
 // Exact predicates and order of the original filtrarEjercicios() function.
 return exercises.filter(e=>{
  const fs=fundamentals(e);
  return (!sectionActive||query||inSection(e))&&
   (!school||school==='Todas'||e.escuela===school)&&
   (!required.length||required.every(f=>fs.includes(f)))&&
   (!level||level==='Todos'||(e.nivel||'Intermedio')===level)&&
   (!type||type==='Todos'||(e.tipo||'')===type)&&
   (!favorites||favorites==='Todos'||Boolean(e.favorito))&&
   (!query||[e.nombre,e.descripcion,e.objetivo,fs.join(' '),e.material,e.tipo||'']
     .join(' ').toLowerCase().includes(query));
 });
}
