// A visual-only copy escapes every battlefield overflow/stacking container.
// Keep the real card in place so layout, React ownership and targeting stay intact.
export function animateAttack(source, target) {
 const a=source.getBoundingClientRect(), b=target.getBoundingClientRect();
 const dx=b.left+b.width/2-a.left-a.width/2, dy=b.top+b.height/2-a.top-a.height/2;
 const ghost=source.cloneNode(true);
 const originals=[source,...source.querySelectorAll('*')];
 const copies=[ghost,...ghost.querySelectorAll('*')];
 // Preserve styles inherited from the game, including responsive card typography.
 originals.forEach((node,index)=>{
  const style=getComputedStyle(node),copy=copies[index];
  for(const property of style)copy.style.setProperty(property,style.getPropertyValue(property));
  copy.removeAttribute('id');copy.removeAttribute('data-unit');
 });
 ghost.classList.add('attack-flight');
 ghost.setAttribute('aria-hidden','true');ghost.inert=true;
 Object.assign(ghost.style,{position:'fixed',left:`${a.left}px`,top:`${a.top}px`,width:`${a.width}px`,height:`${a.height}px`,margin:'0',transform:'none',transition:'none',pointerEvents:'none',zIndex:'90'});
 document.body.appendChild(ghost);
 const visibility=source.style.visibility;
 source.style.visibility='hidden';
 const cleanup=()=>{ghost.remove();source.style.visibility=visibility;};
 try {
  const animation=ghost.animate([
   {transform:'translate(0,0) scale(1)'},
   {transform:'translate(0,0) scale(1.12)',offset:.2},
   {transform:`translate(${dx*.85}px,${dy*.85}px) scale(1.07)`,offset:.65},
   {transform:'translate(0,0) scale(1)'}
  ],{duration:1500,easing:'ease-in-out'});
  // Cancellation (leaving/restarting a match) must restore the original too.
  animation.finished.then(cleanup,cleanup);
  return animation;
 } catch(error) {cleanup();throw error;}
}
