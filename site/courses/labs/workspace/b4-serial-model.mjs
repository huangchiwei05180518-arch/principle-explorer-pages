export const words=[0xa5,0x3c,0xff,0x00,0xa5,0x12,0xfe,0x44];
const flipped=(a,b)=>(a^b).toString(2).replace(/0/g,"").length;

export function compareDelay(input,enables){
  let shift=[0,0,0,0],memory=[0,0,0,0],pointer=0;
  let shiftFlips=0,wordFlips=0,pointerFlips=0;
  const states=[{shift,memory,pointer,shiftFlips,wordFlips,pointerFlips,output:null,shiftOut:null,word:null,selected:null,accepted:false}];
  input.forEach((word,i)=>{
    const selected=pointer,accepted=Boolean(enables[i]),output=accepted?memory[selected]:null;
    const shiftOut=accepted?shift.at(-1):null;
    if(accepted){
      const shifted=[word,...shift.slice(0,-1)];
      shiftFlips+=shifted.reduce((n,value,j)=>n+flipped(value,shift[j]),0);
      wordFlips+=flipped(memory[selected],word);
      pointerFlips+=2;
      shift=shifted;
      memory=memory.map((value,j)=>j===selected?word:value);
      pointer=(pointer+1)%memory.length;
    }
    states.push({shift,memory,pointer,shiftFlips,wordFlips,pointerFlips,output,shiftOut,word,selected,accepted});
  });
  return states;
}
