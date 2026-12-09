import {initial,parameters} from '../workspace/scan.mjs';
export function scanCaseMode(params){
  return params.get('tool')==='scan'&&params.get('example')==='scan'?(params.get('mode')==='boundary'?'boundary':'scan'):null;
}
export function oldScanDestination(params){
  if((params.has('course')&&params.get('course')!=='vlsi-test')||params.get('lab')!=='scan')return null;
  return '/principle-explorer-pages/courses/labs/circuit/?'+new URLSearchParams({tool:'scan',example:'scan',...parameters(initial(params))});
}
