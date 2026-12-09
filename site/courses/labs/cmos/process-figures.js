(() => {
'use strict';

const paint = {
 n: '#94cbbc', p: '#e5a9a2', poly: '#df984e',
 metal: '#5c82b6', m2: '#8869a8', contact: '#26394d',
 well: '#d9e9f4', sub: '#f4e4d1', oxide: '#a5c9e1', ild: '#eef4f8',
 wellEdge: '#547c99', subEdge: '#967c66', cut: '#576b7c',
};
const layers = {
 n: 'n+ active', p: 'p+ active', poly: 'Polysilicon',
 metal: 'Metal 1', m2: 'Metal 2', contact: 'Contact / via',
 well: 'n-well', sub: 'p-substrate', oxide: 'Gate oxide', ild: 'Dielectric',
};
const dot = (x,y) => `<rect x="${x-3}" y="${y-3}" width="6" height="6" fill="${paint.contact}" stroke="#fff" stroke-width=".6"/>`;
const cutLine = d => `<path class="process-cut" d="${d}" pointer-events="none"/>`;
function addLegends(root){
 root.querySelectorAll('[data-process-legend]').forEach(legend=>{
 const keys=legend.dataset.processLegend.split(' ');
 legend.innerHTML=keys.map(key=>`<span><i style="--color:${paint[key]}"></i>${layers[key]}</span>`).join('');
 });
}
window.CmosProcess = {paint, dot, cutLine, addLegends};
})();

