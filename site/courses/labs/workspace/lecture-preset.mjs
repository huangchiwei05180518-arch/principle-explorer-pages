export function withLecturePreset(practice,lecture){
  function model(preset){return preset==='lecture'?lecture:practice;}
  return {
    initial(params){
      const preset=params.get('preset')==='lecture'?'lecture':'practice';
      return {preset,value:model(preset).initial(params)};
    },
    parameters({preset,value}){
      return {...(preset==='lecture'?{preset}:{}),...model(preset).parameters(value)};
    },
    update(state,key,value){
      if(key==='preset'){
        if(!['lecture','practice'].includes(value)||value===state.preset) return state;
        return {preset:value,value:model(value).initial(new URLSearchParams())};
      }
      return {...state,value:model(state.preset).update(state.value,key,value)};
    },
    frame({preset,value}){
      const frame=model(preset).frame(value);
      return {...frame,controls:[
        {key:'preset',kind:'select',label:'例題來源',value:preset,options:[
          {value:'practice',label:'課文小例'},{value:'lecture',label:'台科講義原例'}
        ]},...frame.controls]};
    }
  };
}
