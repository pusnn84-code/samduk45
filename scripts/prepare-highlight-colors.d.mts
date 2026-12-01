export function upgradeHighlightColors(client:{query:(sql:string)=>Promise<{rows:Record<string,unknown>[]}>}):Promise<{status:string}>;
export function prepareProductionHighlightColors(env?:Record<string,string|undefined>):Promise<{status:string}>;
