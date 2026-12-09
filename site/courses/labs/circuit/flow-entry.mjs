import {initial,parameters} from './flow-lesson.mjs';
const example='flow-report';
export function flowURL(state){
 return '/principle-explorer-pages/courses/labs/circuit/?'+new URLSearchParams({tool:'cad',example,...parameters(state)});
}
export function oldFlowDestination(params){
 return (!params.has('course')||params.get('course')==='vlsi-design')&&params.get('lab')===example?flowURL(initial(params)):null;
}
export function flowEntry(params){
 return params.get('tool')==='cad'&&params.get('example')===example?initial(params):null;
}
