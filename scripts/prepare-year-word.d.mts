import type {Client} from 'pg';
export function upgradeYearWord(client:Client):Promise<{status:string}>;
export function prepareProductionYearWord(env?:NodeJS.ProcessEnv):Promise<{status:string}>;
