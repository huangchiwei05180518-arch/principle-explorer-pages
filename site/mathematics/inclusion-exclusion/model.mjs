export function analyze(masks){
 if(!Array.isArray(masks)||masks.length>100||masks.some(m=>!Number.isInteger(m)||m<0||m>7))throw new RangeError('membership masks 0..7; at most 100 elements');
 const regions=Array(8).fill(0),intersections=Array(8).fill(0);
 for(const m of masks){regions[m]++;for(let s=1;s<8;s++)if((m&s)===s)intersections[s]++;}
 const singles=intersections[1]+intersections[2]+intersections[4],pairs=intersections[3]+intersections[5]+intersections[6],triple=intersections[7];
 return {regions,intersections,singles,pairs,triple,union:singles-pairs+triple,outside:regions[0],exactlyTwo:regions[3]+regions[5]+regions[6]};
}
export function choose(n,k){if(!Number.isInteger(n)||!Number.isInteger(k)||n<0||n>50)throw new RangeError('n:0..50');if(k<0||k>n)return 0;let a=1;for(let i=1;i<=Math.min(k,n-k);i++)a=a*(n-i+1)/i;return Math.round(a);}
export function bounded(total,bounds){if(!Number.isInteger(total)||total<0||total>20||!Array.isArray(bounds)||bounds.length<1||bounds.length>8||bounds.some(b=>!Number.isInteger(b)||b<0||b>20))throw new RangeError('small nonnegative integers required');let sum=0,k=bounds.length;for(let s=0;s<(1<<k);s++){let shift=0,bits=0;for(let i=0;i<k;i++)if(s&(1<<i)){shift+=bounds[i]+1;bits++;}let rem=total-shift;if(rem>=0)sum+=(bits%2?-1:1)*choose(rem+k-1,k-1);}return sum;}
