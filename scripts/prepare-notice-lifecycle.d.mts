export function upgradeNoticeLifecycle(client:{query:(sql:string)=>Promise<{rows:Record<string,unknown>[]}>}):Promise<{status:string}>;
export function prepareProductionNoticeLifecycle(env?:Record<string,string|undefined>):Promise<{status:string}>;
