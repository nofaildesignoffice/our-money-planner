/* Motion Mini 15.0.3: short entrance animations, no navigation delays. */
(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),running=new Map(),pending=new Set();let frame=0;
  const selector='.panel,[role="tabpanel"],dialog,.choice-list,.month-picker,.info-tooltip';
  function finish(element){const item=running.get(element);if(!item)return;item.controls.cancel();element.style.opacity=item.opacity;element.style.transform=item.transform;running.delete(element);}
  function enter(element){
    finish(element);if(reduced.matches||!element.getClientRects().length||!window.MoneyMotionLib?.animate)return;
    const popup=element.matches('dialog,.choice-list,.month-picker,.info-tooltip'),opacity=element.style.opacity,transform=element.style.transform;
    const controls=MoneyMotionLib.animate(element,{opacity:[0,1],transform:[popup?'translateY(5px) scale(.99)':'translateY(8px)','none']},{duration:popup?.16:.22,ease:[.22,1,.36,1]});
    running.set(element,{controls,opacity,transform});controls.then(()=>{if(running.get(element)?.controls===controls)finish(element);});
  }
  function schedule(element){pending.add(element);if(frame)return;frame=requestAnimationFrame(()=>{frame=0;const visible=[...pending].filter(el=>el.isConnected&&el.getClientRects().length);pending.clear();visible.filter(el=>!visible.some(parent=>parent!==el&&parent.contains(el))).forEach(enter);});}
  new MutationObserver(records=>{for(const record of records){const el=record.target;if(!el.matches(selector))continue;if(el.hidden||(el.matches('dialog')&&!el.open)){finish(el);continue;}schedule(el);}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden','open','aria-labelledby']});
  reduced.addEventListener('change',()=>{if(reduced.matches){pending.clear();for(const element of [...running.keys()])finish(element);}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const element of [...running.keys()])finish(element);});
})();
