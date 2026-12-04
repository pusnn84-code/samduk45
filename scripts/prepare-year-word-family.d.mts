import type {Client} from "pg";
export function upgradeYearWordFamily(client:Client):Promise<{status:string}>;
export function prepareProductionYearWordFamily(env?:Record<string,string|undefined>):Promise<{status:string}>;
