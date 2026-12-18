/** Build flag: only the string 'true' enables Ask. Anything else is a hard off and Ask never calls the API. */
export const ASK_BUILD_ENABLED = import.meta.env.VITE_ASK_ENABLED === 'true';
