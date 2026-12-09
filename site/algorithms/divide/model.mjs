export function lowerBoundTrace(a,x){if(a.some((v,i)=>!Number.isFinite(v)||(i&&v<a[i-1]))||!Number.isFinite(x))throw RangeError('需要非遞減有限數字與有限目標');let lo=0,hi=a.length;const states=[{lo,hi,mid:null,action:'start'}];while(lo<hi){const mid=lo+Math.floor((hi-lo)/2);if(a[mid]<x){lo=mid+1;states.push({lo,hi,mid,action:'discard-left'});}else{hi=mid;states.push({lo,hi,mid,action:'keep-mid'});}}return{index:lo,states};}
export function mergeTrace(left,right){if(left.length+right.length>32)throw RangeError("逐步合併教具兩列合計最多32個數字；請縮短輸入後重新建立。這是教具限制，不是合併演算法的限制。");const a=left.map((v,i)=>({v,id:'L'+i})),b=right.map((v,i)=>({v,id:'R'+i}));if([a,b].some(xs=>xs.some((v,i)=>!Number.isFinite(v.v)||(i&&v.v<xs[i-1].v))))throw RangeError('兩列都需已排序');let i=0,j=0,comparisons=0;const out=[],states=[{i,j,out:[],comparisons}];while(i<a.length||j<b.length){let take;if(i===a.length)take=b[j++];else if(j===b.length)take=a[i++];else{comparisons++;take=a[i].v<=b[j].v?a[i++]:b[j++];}out.push(take);states.push({i,j,out:out.map(x=>({...x})),comparisons});}return{out,states,comparisons};}
export function mergeSortTrace(values){
 if(values.length>32||values.some(v=>!Number.isFinite(v)))throw RangeError('請輸入至多32個有限數字');
 const a=values.map((v,id)=>({v,id})),events=[];let comparisons=0;
 const snap=(kind,lo,hi,depth)=>events.push({kind,lo,hi,depth,comparisons,array:a.map(x=>({...x}))});
 function sort(lo,hi,depth){snap('visit',lo,hi,depth);if(hi-lo<=1){snap('base',lo,hi,depth);return;}let mid=lo+Math.floor((hi-lo)/2);sort(lo,mid,depth+1);sort(mid,hi,depth+1);const left=a.slice(lo,mid),right=a.slice(mid,hi),out=[];let i=0,j=0;while(i<left.length||j<right.length){if(i===left.length)out.push(right[j++]);else if(j===right.length)out.push(left[i++]);else{comparisons++;out.push(left[i].v<=right[j].v?left[i++]:right[j++]);}}a.splice(lo,hi-lo,...out);snap('merge',lo,hi,depth);}
 sort(0,a.length,0);return{out:a,events,comparisons};
}
export function costLevels(n,mode='merge'){
 if(!Number.isInteger(n)||n<1||n>128)throw RangeError('n需為1至128的整數');
 if(!['merge','binary','scan'].includes(mode))throw RangeError('未知模型');
 let sizes=[n],depth=0,levels=[];
 while(sizes.length){const active=sizes.filter(s=>s>1);levels.push({depth,sizes:[...sizes],work:mode==='binary'?active.length:active.reduce((a,b)=>a+b,0),bases:sizes.filter(s=>s===1).length});const next=[];for(const s of active){if(mode==='merge')next.push(Math.floor(s/2),Math.ceil(s/2));else next.push(Math.ceil(s/2));}sizes=next;depth++;}return levels;
}
