import type {Client} from 'pg';
export function upgradeYearWord(client:Client):Promise<{status:string}>;
export function prepareProductionYearWord(env?:Record<string,string|undefined>):Promise<{status:string}>;
