// Pure request-state policy shared by web and mobile. No request replay or storage.
export const isAccessFailure=status=>[401,403,404].includes(status);
export function isCurrentResponse(sequence,lastApplied){return sequence>=lastApplied}
export function isUncertainWrite(error){return !error?.status||error.status>=500}
