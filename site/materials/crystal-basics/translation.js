// Each leg transports the SAME group by exactly one site; fixed row and ruler are never redrawn.
(function () {
  'use strict';
  function motion({draw,announce,controls,reduced,raf,caf,now}) {
    let at=0, goal=0, flight=null, handle=null, epoch=0;
    const send=()=>controls({at,goal,moving:!!flight});
    const stop=()=>{epoch++;if(handle!==null)caf(handle);handle=null;flight=null};
    const finish=()=>{at=flight.to;flight=null;handle=null;draw(at);announce(at);send();if(at<goal)play(at,at+1)};
    function play(from,to) {
      flight={from,to};draw(from);send();
      if(reduced()){finish();return}
      const start=now(), stamp=epoch;
      const frame=t=>{if(stamp!==epoch||!flight)return;
        const p=Math.min(1,Math.max(0,(t-start)/780));
        if(p===1){finish();return}
        draw(from+(to-from)*p*p*(3-2*p));handle=raf(frame);
      };handle=raf(frame);
    }
    const api={
      next(){if(goal>=2)return;goal++;send();if(!flight)play(at,at+1)},
      replay(){if(flight||!at)return;stop();goal=at;play(at-1,at)},
      reset(){stop();at=0;goal=0;draw(0);announce(0);send()},
      preference(){if(reduced()&&flight){const to=flight.to;stop();flight={to};finish()}}
    };
    api.reset();return api;
  }
  function mount(root,media) {
    const group=root.querySelector('#lineMovingRow'), label=root.querySelector('#linePosition'), result=root.querySelector('#lineResult');
    const next=root.querySelector('[data-line-next]'), replay=root.querySelector('[data-line-replay]'), home=root.querySelector('[data-line-reset]');
    const feedback=[
      '尚未移動。',
      '圈住的 A 已從 0 到了 0.20 nm，上方卻是 B。同一位置的種類不同，整列不重合。再移一格前，猜猜 A 這次會對上誰。',
      '圈住的 A 從 0.20 繼續到 0.40 nm，對上上排的 A；每個 B 也都對上 B。相鄰原子距離是 0.20 nm，但整個 A、B 圖樣最短要移 0.40 nm 才重合。'
    ];
    const api=motion({
      draw(step){group.setAttribute('transform','translate('+(step*64).toFixed(3)+' 0)');label.textContent=(step*.2).toFixed(2)+' nm'},
      announce(step){result.textContent=feedback[step]},
      controls({at,goal,moving}){
        if(moving)result.textContent=goal===at?'正在重播上一步，注意圈住的 A 從哪一條刻度出發。':'正在平移：盯住圈住的 A，看看它最後停在哪一顆原子下方。';
        next.setAttribute('aria-disabled',String(goal===2));next.textContent=goal===0?'向右移 0.20 nm':goal===1?'再移一步，到 0.40 nm':'已走完兩步';
        replay.setAttribute('aria-disabled',String(!at||moving));home.setAttribute('aria-disabled',String(!at&&!moving&&!goal));
      },reduced:()=>media.matches,raf:f=>requestAnimationFrame(f),caf:id=>cancelAnimationFrame(id),now:()=>performance.now()
    });
    for(const [b,fn] of [[next,'next'],[replay,'replay'],[home,'reset']])b.addEventListener('click',()=>{if(b.getAttribute('aria-disabled')!=='true')api[fn]()});
    media.addEventListener?.('change',api.preference);root.classList.add('line-ready');
    return api;
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={motion,mount};
  if(typeof document!=='undefined'){const root=document.getElementById('translation-workbench');if(root)mount(root,window.matchMedia('(prefers-reduced-motion: reduce)'))}
})();
