/* Only for containers owned by the training workflow. Retain the live DOM
 * (including input drafts and focus) on a refresh with unchanged markup. */
export function createOwnedMarkupRenderer(){
 let rendered=new WeakMap();
 return {
  write(node,html){
   if(!node)return false;
   if(rendered.get(node)===html)return false;
   node.innerHTML=html;rendered.set(node,html);return true;
  },
  reset(){rendered=new WeakMap();}
 };
}
