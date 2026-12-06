// EAS file environment variable, never commit Google service credentials.
export default ({config})=>({...config,android:{...config.android,...(process.env.GOOGLE_SERVICES_JSON?{googleServicesFile:process.env.GOOGLE_SERVICES_JSON}:{})}});
