import {jobs,interval,simulate} from './model.mjs';
const byId=x=>document.getElementById(x);
const lab=byId('simulator'),order=byId('order-rule'),prev=byId('back'),next=byId('advance'),log=byId('decision'),list=byId('schedule-list');
let decisions=[],step=0;
const names=xs=>xs.map(x=>x.name).join('、');
function render(){
  const processed=decisions.slice(0,step), kept=processed.filter(x=>!x.conflicts.length).map(x=>x.job);
  // Rebuild only non-focusable list items. Navigation focus stays on its button.
  list.replaceChildren(...decisions.map(({job,conflicts},i)=>{
    const li=document.createElement('li');
    const status=i>=step?'待檢查':conflicts.length?'略過':'已排';
    const name=document.createElement('span'),state=document.createElement('span');
    name.textContent=job.name+' '+interval(job);state.textContent=status;
    li.className=i>=step?'pending':conflicts.length?'skipped':'accepted';
    if(i===step-1)li.setAttribute('aria-current','step');
    li.append(name,state);return li;
  }));
  let sentence=step?'':'還沒答應任何一場。先看'+decisions[0].job.name+'，猜猜這條規則會留下哪些場次。';
  if(step){
    const {job,conflicts}=decisions[step-1];const before=processed.slice(0,-1).filter(x=>!x.conflicts.length).map(x=>x.job);
    if(conflicts.length)sentence=job.name+'和已排的'+names(conflicts)+'重疊，略過。';
    else if(!before.length)sentence='教室還空著，接受'+job.name+'。';
    else if(order.value==='finish'){
      const last=before.at(-1);sentence=job.name+'從 '+job.s+' 開始，'+(job.s===last.f?'恰好等於':'晚於')+last.name+'的結束刻度 '+last.f+'，接受。';
    }else sentence=job.name+'和已排的各場都不重疊，接受。';
    sentence+=' '+(step===decisions.length?'最後排了':'目前已排')+kept.length+' 場：'+names([...kept].sort((a,b)=>a.s-b.s))+'。';
  }
  log.textContent='第 '+step+' / '+decisions.length+' 步。'+sentence;
  prev.setAttribute('aria-disabled',String(step===0));
  next.setAttribute('aria-disabled',String(step===decisions.length));
}
function restart(){step=0;decisions=simulate(jobs,order.value);render();}
prev.addEventListener('click',()=>{if(step>0){step--;render();}});
next.addEventListener('click',()=>{if(step<decisions.length){step++;render();}});
order.addEventListener('change',restart);restart();lab.hidden=false;
