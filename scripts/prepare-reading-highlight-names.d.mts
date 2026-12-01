export function upgradeReadingHighlightNames(client:{query:(sql:string)=>Promise<{rows:Record<string,unknown>[]}>}):Promise<{status:string}>;
export function prepareProductionReadingHighlightNames(env?:Record<string,string|undefined>):Promise<{status:string}>;
