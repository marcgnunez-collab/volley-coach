// In Vite only, compile the canonical TypeScript entry directly. The original
// HTML still has the stable legacy URL for historical standalone recovery.
export function useCanonicalDomainEntry(html){
 const entry=/<script\b(?=[^>]*\bid="vc2055-domain")(?=[^>]*\btype="module")(?=[^>]*\bsrc="\.\/vc2055-domain-core\.mjs(?:\?[^"<>]*)?")[^>]*><\/script>/g;
 const matches=[...html.matchAll(entry)];
 if(matches.length!==1)throw Error('Expected exactly one classic domain module placeholder');
 return html.replace(entry,tag=>tag.replace(/\bsrc="\.\/vc2055-domain-core\.mjs(?:\?[^"<>]*)?"/,'src="./src/vc2055-entry.ts"'));
}
