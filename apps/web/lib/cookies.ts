// Compartido entre CookieBanner.tsx (pide el consentimiento) y
// GoogleAnalytics.tsx (lo consulta antes de cargar el script): son
// componentes montados por separado en el layout, sin estado en común, así
// que se avisan con un evento de window cuando el usuario decide.
export const CLAVE_CONSENTIMIENTO_COOKIES = "cookies_aceptadas";
export const EVENTO_CONSENTIMIENTO_COOKIES = "cookies-consentimiento-cambio";
