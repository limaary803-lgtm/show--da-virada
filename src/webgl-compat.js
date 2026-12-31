// Retry with a basic context when a mobile GPU rejects the preferred attributes.
import * as T from 'three';
export function createCompatibleRenderer({antialias=true,powerPreference='default'}={}){
 const modes=[{antialias,powerPreference,alpha:false,stencil:false},{antialias:false,powerPreference:'low-power',alpha:false,stencil:false},{antialias:false,alpha:false,stencil:false}];
 let last;
 for(const options of modes){
  try{return new T.WebGLRenderer(options)}
  catch(e){last=e;}
 }
 const e=new Error('Não foi possível obter um contexto WebGL2.');e.cause=last;e.code='WEBGL_UNAVAILABLE';throw e;
}
