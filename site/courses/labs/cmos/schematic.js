(() => {
'use strict';

// The gate lead ends at the PMOS bubble or at the NMOS plate.
const gateOffset = type => type === 'p' ? 52 : 38;
function transistor({type, id, x, y, mirror = false, on = false}) {
 const orientation = mirror ? ' scale(-1 1)' : '';
 return `<g class="mos-device" data-device="${id}" data-type="${type}" data-state="${on?'on':'off'}" transform="translate(${x} ${y})${orientation}">
  <path class="channel" d="M0 -16h-20v32h20"/>
  <path class="gate-plate" d="M-38 -11v22"/>
  ${type==='p'?'<circle class="gate-bubble" cx="-45" cy="0" r="7"/>':''}
 </g>`;
}
window.CmosSchematic = {gateOffset, transistor};
})();

