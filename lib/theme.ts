export type ThemePref = 'dark' | 'light' | 'system'
export type ResolvedTheme = 'dark' | 'light'

export const THEME_STORAGE_KEY = 'northstack-theme'
export const DEFAULT_THEME_PREF: ThemePref = 'dark'
export const LIGHT_QUERY = '(prefers-color-scheme: light)'

/**
 * Runs in <head> before first paint. Sets `data-theme` (resolved: dark | light), which the CSS keys on,
 * and `data-theme-pref` (the user's choice: dark | light | system), which the toggle reads after mount.
 */
export const themeInitScript = `(function(){var d=document.documentElement,p=${JSON.stringify(DEFAULT_THEME_PREF)};try{var s=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(s==="dark"||s==="light"||s==="system")p=s}catch(e){}var r=p;if(p==="system"){r="dark";try{if(window.matchMedia(${JSON.stringify(LIGHT_QUERY)}).matches)r="light"}catch(e){}}d.setAttribute("data-theme",r);d.setAttribute("data-theme-pref",p)})()`
