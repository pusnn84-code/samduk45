import {readdirSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {it,expect} from 'vitest';
import {COMMUNITY_2027} from '../../src/content/community-2027';
function sources(dir:string):string[]{return readdirSync(dir,{withFileTypes:true}).flatMap(item=>{const p=path.join(dir,item.name);return item.isDirectory()?sources(p):/\.(?:tsx?|m?js|json|html|svg)$/.test(p)?[p]:[];});}
it('uses the same new pastoral motto throughout user-facing source and the guide',()=>{
 expect(COMMUNITY_2027.motto).toBe('우리가 생명의 물길 되어');
 const files=[...sources('app'),...sources('components'),...sources('src'),'public/guide.html'];
 expect(files.filter(p=>readFileSync(p,'utf8').includes('너른 사랑의 해'))).toEqual([]);
 expect(readFileSync('public/guide.html','utf8')).toContain(COMMUNITY_2027.motto);
 expect(readFileSync('components/autumn-light/AutumnLight.tsx','utf8')).toContain('COMMUNITY_2027.motto');
});
