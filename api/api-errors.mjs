import {isDatabaseUnavailable,safeErrorCode} from './monitoring.mjs';
export function apiErrorHandler(monitoring){
 return (err,req,res,_next)=>{
  const parserErrors={'entity.too.large':[413,'Request is too large'],'entity.parse.failed':[400,'Invalid JSON request'],'encoding.unsupported':[415,'Unsupported request encoding'],'charset.unsupported':[415,'Unsupported request encoding']};
  if(res.headersSent){res.destroy();return}
  const parser=Object.hasOwn(parserErrors,err.type)?parserErrors[err.type]:null;
  if(parser)return res.status(parser[0]).json({error:parser[1]});
  const unavailable=isDatabaseUnavailable(err),status=unavailable?503:500;
  monitoring.event('api_error',{requestId:req.requestId,code:safeErrorCode(err),status});
  return res.status(status).json({error:unavailable?'Service temporarily unavailable':'Unexpected server error',requestId:req.requestId});
 };
}
