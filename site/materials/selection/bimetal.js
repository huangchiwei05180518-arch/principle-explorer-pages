(()=>{'use strict';
const by=id=>document.getElementById(id),condition=by('thermal-case'),guess=by('thermal-guess'),form=by('guess-form'),msg=by('thermal-msg'),results=by('results');
const data={warm:{right:'brass',why:'相對 20 °C，黃銅的自由端向右移得較遠，最後會較長。接合後黃銅在外弧，整片朝鋼側彎。'},chill:{right:'steel',why:'兩片都比原先短，但黃銅縮得更多。鋼的自由長度反而較長，接合後鋼在外弧，整片朝黃銅側彎。'},zero:{right:'straight',why:'終溫就是平直、無初始應力的接合溫度，兩片都沒有熱伸長差；沒有外力或其他變化時仍平直。'}};
function clear(){msg.textContent='';results.hidden=true;for(const k of Object.keys(data))by('bend-'+k).hidden=true;}
function pick(){for(const k of Object.keys(data))by('free-'+k).hidden=(k!==condition.value);guess.value='';clear();}
condition.addEventListener('change',pick);guess.addEventListener('change',clear);
form.addEventListener('submit',e=>{e.preventDefault();if(!guess.value)return;const v=data[condition.value];msg.textContent=(guess.value===v.right?'判斷正確。':'再比一次兩個自由端。')+v.why;results.hidden=false;for(const k of Object.keys(data))by('bend-'+k).hidden=k!==condition.value;});
by('scenario').hidden=false;form.hidden=false;pick();
})();
