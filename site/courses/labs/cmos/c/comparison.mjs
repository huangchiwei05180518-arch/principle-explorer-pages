const wrap=(width,height,title,body)=>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-labelledby="title">'+
  '<title id="title">'+title+'</title><g fill="#283b3d" font-family="system-ui,sans-serif" font-size="15">'+body+'</g></svg>';
const label=(x,y,word,attributes="")=>'<text x="'+x+'" y="'+y+'" '+attributes+'>'+word+'</text>';
const line=(points,color,extra="")=>'<path d="'+points+'" fill="none" stroke="'+color+'" '+extra+'/>';
const circle=(x,y,r,fill,extra="")=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';

export function deadlineFigure(cases) {
  const left=135, right=442, t=x=>left+(right-left)*x/4;
  let body=line("M"+t(3)+" 24V181","#a34229",'stroke-dasharray="4 3"')+
    label(t(3),19,"Deadline",'text-anchor="middle" fill="#a34229"');
  const dot=(x,y,color,outline="")=>circle(t(x),y,3.1,color,outline);
  cases.forEach(({name,events},i)=>{
    const row=43+i*36;
    body+=label(7,row+5,name)+line("M"+left+" "+row+"H"+right,"#b6c3be");
    for(const {launch,settled} of events){
      body+=dot(launch,row-5,"white",'stroke="#677785"');
      if(settled!==undefined)body+=dot(settled,row+5,settled<=3?"#157567":"#a34229");
    }
  });
  for(const tick of [0,1,2,3,4])body+=label(t(tick),201,tick,'text-anchor="middle"');
  body+=label(446,201,"ns");
  body+=circle(138,219,3.1,"white",'stroke="#677785"')+label(149,224,"Input");
  body+=circle(220,219,3.1,"#157567")+label(231,224,"On time");
  body+=circle(320,219,3.1,"#a34229")+label(331,224,"Late");
  return wrap(466,235,"Eight input and output events against the shared three nanosecond deadline",body);
}

export function levelFigure(cases) {
  const left=48, right=430, start=.65, end=2.75;
  const x=t=>left+(t-start)/(end-start)*(right-left);
  let body="";
  cases.forEach(({name,time,signals},i)=>{
    const bottom=131+i*148, top=bottom-91;
    const y=v=>bottom-v/1.8*91;
    body+=label(9,21+i*148,name);
    for(const voltage of [0,1.8])body+=line("M"+left+" "+y(voltage)+"H"+right,"#a6b7af")+
      label(left-7,y(voltage)+5,voltage.toFixed(1),'text-anchor="end"');
    body+=line("M"+x(1)+" "+top+"V"+bottom,"#71827b",'stroke-dasharray="4 3"');
    for(const [key,color,dash] of [["v(x)","#476494",""],["v(y)","#1b7567",""],["v(d)","#a34229",'stroke-dasharray="5 3"']]){
      const nodes=[];
      time.forEach((t,j)=>{
        if(j%4===0&&t>=start&&t<=end)nodes.push(x(t).toFixed(2)+","+y(signals[key][j]).toFixed(2));
      });
      body+=line("M"+nodes.join("L"),color,'stroke-width="2.4" '+dash);
    }
    for(const tick of [1,1.5,2,2.5])body+=label(x(tick),bottom+22,tick,'text-anchor="middle"');
  });
  body+=label(9,49,"V")+label(428,301,"ns",'text-anchor="end"');
  body+=line("M48 329h18","#476494",'stroke-width="2.4"')+label(72,334,"Node X");
  body+=line("M145 329h18","#1b7567",'stroke-width="2.4"')+label(169,334,"Output Y");
  body+=line("M253 329h18","#a34229",'stroke-width="2.4" stroke-dasharray="5 3"')+
    label(277,334,"Direct inverter")+label(48,358,"Vertical marker: input crosses 50%");
  return wrap(448,370,"Level shifter node voltages with strong and weak input drive",body);
}
