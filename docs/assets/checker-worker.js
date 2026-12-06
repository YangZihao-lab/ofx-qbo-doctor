import {diagnoseOfx} from './doctor.js';
export function handleCheck(data) {
  const id=Number.isSafeInteger(data?.id)&&data.id>0?data.id:0;
  if(!id||typeof data?.text!=='string'||data.text.length>8*1024*1024)return {id,ok:false,error:'The local request is outside the supported size or text format.'};
  try{return {id,ok:true,result:diagnoseOfx(data.text)};}
  catch{return {id,ok:false,error:'This file could not be checked in the supported format subset.'};}
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope) {
  self.onmessage=event=>{self.postMessage(handleCheck(event.data));self.close();};
}
