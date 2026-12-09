import {fileLink} from "../a6/evidence.mjs";
import {choices,timingBudget,budgetFigure} from "./model.mjs";

const by=name=>document.getElementById("borrow-"+name);
const controls=Object.keys(choices).map(key=>[key,by(key)]);
const signed=value=>value<0?"−"+Math.abs(value):"+"+value;

function render(updateRoute){
    const url=new URL(location.href);
    const params=Object.fromEntries(controls.map(([key,control])=>{
        url.searchParams.set(key,control.value);
        return [key,Number(control.value)];
    }));
    if(updateRoute)history.replaceState(history.state,"",url);
    const result=timingBudget(params);
    const chart=budgetFigure(result);
    by("plot").innerHTML=chart;
    by("result").textContent=`借 ${result.borrowed}／${result.maxBorrow} ps · 整圈餘裕 ${signed(result.cycleSlack)} ps · 保持餘裕 ${signed(result.holdSlack)} ps`;
    const project={kind:"ideal timing budget",units:"ps",route:url.pathname+url.search,params,result};
    fileLink(by("svg"),"latch-budget.svg",chart,"image/svg+xml");
    fileLink(by("json"),"latch-budget.json",JSON.stringify(project,null,2)+"\n","application/json");
}

for(const [,control] of controls)control.addEventListener("change",()=>render(true));
export function update(){
    const params=new URLSearchParams(location.search);
    for(const [key,control] of controls){
        const value=Number(params.get(key));
        control.value=String(choices[key].includes(value)?value:choices[key][0]);
        control.disabled=false;
    }
    render(false);
}
