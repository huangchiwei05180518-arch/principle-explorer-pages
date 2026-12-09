import {u5DelayLesson,delayFixture} from './timing-delay-entry.mjs?v=1';
import {u5FramesLesson,framesFixture} from './timing-frames-entry.mjs?v=1';
import {b5Lesson,b5Project} from './b5-project.mjs?v=u7-4bit-1';
import {u7Lessons,u7EntryProject} from './u7-panel.mjs?v=u7-csa4-1';
import {atpgLesson} from './atpg-entry.mjs';
import {atpgProject} from './atpg-replay.mjs';
import {preset,validate} from './project.mjs?v=u7-4bit-1';
export const lessonId='u1-full-adder';
export const tools=['edit','net','test','cad','wave','scan'];
const names={a:'A',b:'B',ci:'CIN',x:'P',s:'S',g1:'G',g2:'H',c:'C',sy:'SUM',co:'COUT'};

export function lessonProject(){
 const p=preset('full');
 p.title='U1 一級全加器（P／G／H／S／C）';
 for(const n of p.nodes)n.name=names[n.id]??n.name;
 validate(p,true);
 return p;
}

export function openEntry(params,storage,key){
 const kind=params.get('lesson');
 if(kind===u5DelayLesson){const project=delayFixture();validate(project,true);return {lesson:true,lessonKind:kind,tool:'scan',template:null,project};}
 if(kind===u5FramesLesson){const project=framesFixture();validate(project,true);return {lesson:true,lessonKind:kind,tool:'scan',template:null,project};}
 if(Object.hasOwn(u7Lessons,kind)){
  const u7Kind=u7Lessons[kind], requested=params.get('tool');
  return {lesson:true,lessonKind:kind,u7Kind,tool:tools.includes(requested)?requested:'edit',template:null,project:u7EntryProject(u7Kind,params)};
 }
 if(kind===b5Lesson)return {lesson:true,lessonKind:b5Lesson,tool:'edit',template:'mult',project:b5Project()};
 if(kind==='cmos-inverter')return {lesson:true,lessonKind:'cmos-inverter',tool:'edit',template:'inverter',project:preset('inverter')};
 if(kind===atpgLesson)return {lesson:true,lessonKind:'atpg',tool:'test',template:null,project:atpgProject(),step:params.get('step')??0};
 const lesson=kind===lessonId;
 const requested=params.get('tool'), tool=tools.includes(requested)?requested:(lesson?'net':'edit');
 const template=params.get('template');
 if(lesson)return {lesson,tool,template:null,project:lessonProject()};
 try{
  const project=template?preset(template):JSON.parse(storage().getItem(key));
  validate(project);
  return {lesson,tool,template,project};
 }catch{return {lesson,tool,template,project:preset('mux')};}
}

export function persistEntry(lesson,storage,key,project){
 if(lesson)return true;
 try{storage().setItem(key,JSON.stringify(project));return true;}catch{return false;}
}
