import {plan,backtrack,initial,candidates,joinJobs} from './weighted-model.mjs';
const el=id=>document.getElementById(id);
const select=el('weight-pick'),prev=el('weight-prev'),next=el('weight-next'),status=el('weight-status');
let step,rows;
function render(){
  prev.setAttribute('aria-disabled',String(step===0));next.setAttribute('aria-disabled',String(step===3));
  const controls=el('weight-candidates');controls.hidden=step===0||step===3;
  let line='';
  if(step===0){line='目前戊收 '+select.value+' 點。尚未重算：先猜猜原本的乙、戊還能保住最佳值嗎？';}
  else if(step<3){
    const row=rows[step===1?5:6],cards=candidates(rows,row.i);
    el('without-plan').textContent=cards.skip;el('with-plan').textContent=cards.take;
    line='第 '+row.i+' 列'+row.job.name+'：不接可收 '+row.skip+' 點；接則為 '+row.job.w+' + OPT('+row.p+') = '+row.job.w+' + '+rows[row.p].best+' = '+row.take+' 點。'+(row.take===row.skip?'兩支平手，依約定回推走「不接」。':row.take>row.skip?'接的總額較高。':'不接的總額較高。');
  }else{
    const {path,picked}=backtrack(rows);line='回推：'+path.map(({name,yes,to})=>(yes?'接':'略過')+name+'→'+to).join('；')+'。按時間排為'+joinJobs(picked)+'，合計 '+rows.at(-1).best+' 點。';
  }
  status.textContent='第 '+step+' / 3 步。'+line;
}
function reset(){rows=plan(initial.map(j=>j.name==='戊'?{...j,w:Number(select.value)}:j));step=0;render();}
select.addEventListener('change',reset);
prev.addEventListener('click',()=>{if(step>0){step--;render();}});
next.addEventListener('click',()=>{if(step<3){step++;render();}});
reset();el('weight-lab').hidden=false;
