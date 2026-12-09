export const waterfall={
 id:'waterfall',
 stages:[
 ['spec','制定規格'],['rtl','撰寫 RTL'],['fv','功能驗證'],['synth','綜合'],
 ['tv','時序驗證'],['pr','佈局布線'],['proto','製作及測試原型'],['delivery','系統整合與軟體測試']
 ]
};
waterfall.edges=waterfall.stages.slice(1).map(([target],i)=>[waterfall.stages[i][0],target,'handoff']);
export const spiral={
 id:'spiral-soc',top:'系統設計與驗證',bottom:['實體綜合','最終佈局布線','投片'],
 lanes:[
 {id:'physical',title:'實體',stages:[['phy-req','實體規格','面積、功耗、時脈設計'],['floorplan','初步樓層規劃'],['update-1','更新樓層規劃'],['update-2','再更新樓層規劃'],['trial-place','試擺置']]},
 {id:'timing',title:'時序',stages:[['tim-req','時序規格','I/O 時序、頻率'],['block-timing','區塊時序規格'],['block-synth','區塊綜合'],null,['top-synth','頂層綜合']]},
 {id:'hardware',title:'硬體',stages:[['hw-req','硬體規格','演算法、巨集分解'],['block-design','區塊選擇與設計'],['block-verify','區塊驗證'],['top-rtl','頂層 RTL'],['top-verify','頂層驗證']]},
 {id:'software',title:'軟體',stages:[['sw-req','軟體規格','開發應用原型'],['prototype-test','測試應用原型'],['app-dev','開發應用'],['app-test','測試應用'],['app-retest','再測試應用']]}
 ],
 // adjacent lanes only; these arrows represent staged exchanges, not prerequisites.
 exchangeBands:[0,1,2,3,4],
 source:'台科 CS5140 L02 Modeling pp.35–38'
};
