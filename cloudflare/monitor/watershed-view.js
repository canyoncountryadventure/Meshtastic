export function createWatershedView({frame,status,origin}){
 let loaded=false;
 frame.addEventListener('load',()=>{loaded=true;status.hidden=true;});
 frame.addEventListener('error',()=>{status.hidden=false;status.textContent='Watershed measurements could not load. Use Refresh measurements to try again.';});
 function enter(){
  if(frame.getAttribute('src'))return;
  status.hidden=false;status.textContent='Loading watershed stations…';
  frame.setAttribute('src','/watershed-app/');
 }
 function refresh(){
  enter();
  const button=frame.contentDocument?.getElementById('refresh');
  if(button){if(!button.disabled)button.click();}
  else if(loaded)frame.contentWindow.location.reload();
 }
 function resize(event){
  if(event.origin!==origin||event.source!==frame.contentWindow||event.data?.type!=='cces-watershed-height')return;
  const height=Number(event.data.height);
  if(Number.isFinite(height)&&height>=300&&height<=100000)frame.style.height=Math.ceil(height)+'px';
 }
 return {enter,refresh,resize};
}
