import {withLecturePreset} from './lecture-preset.mjs';

// Register a module with initial, update, parameters and frame, then assign it to a course.
export const courses=[
  {
    id:'vlsi-design',title:'VLSI 設計自動化',entry:'u2-resource-scheduling',
    experiments:[
      {id:'u2',title:'U2 資源排程、綁定與控制',load:async()=>withLecturePreset(...await Promise.all([import('./u2.mjs?v=native-editor-1'),import('./lecture-schedule.mjs')]))},
      {id:'l11-gate-timing',title:'U2 講義閘級時序',load:()=>import('./lecture-gate-timing.mjs')},
      {id:'l11-running',title:'U2 講義多拍占用',load:()=>import('./lecture-running.mjs')},
      {id:'l11-binding',title:'U2 講義資源綁定',load:()=>import('./lecture-binding.mjs?v=p12-exact-1')},
      {id:'l11-tree',title:'U2 講義 HLS 重排與 MUX',load:()=>import('./lecture-tree.mjs')},
      {id:'l11-linear',title:'U2 講義線性規劃',load:()=>import('./lecture-linear.mjs')},
      {id:'l11-pareto',title:'U2 講義設計取捨',load:()=>import('./lecture-pareto.mjs')},
      {id:'lecture-binding-graphs',title:'U2 講義相容圖與 Left-edge',load:()=>import('./lecture-binding-graphs.mjs?v=binding-bus-1')},
      {id:'hypergraph',title:'U1 講義原例：網路的三種表示',load:()=>import('./lecture-hypergraph.mjs')},
      {id:'lecture-logic',title:'U3 講義布林圖與覆蓋',load:()=>import('./lecture-logic.mjs')},
      {id:'kernels',title:'U3 找出共同子式',load:async()=>withLecturePreset(...await Promise.all([import('./kernels.mjs'),import('./lecture-kernels.mjs')]))},
      {id:'lecture-matrix',title:'U3 講義核心矩陣',load:()=>import('./lecture-matrix.mjs')},
      {id:'mapping',title:'U4 技術映射',load:()=>import('./mapping.mjs')},
      {id:'lecture-mapping-cover',title:'U4 講義元件覆蓋',load:()=>import('./lecture-mapping-cover.mjs')},
      {id:'lecture-kl',title:'U5 講義 KL 分割',load:()=>import('./lecture-kl.mjs')},
      {id:'floorplan',title:'U5 講義樓層規劃',load:()=>import('./floorplan.mjs')},
      {id:'routing-study',title:'U7 接點、軌道、時脈與供電',load:()=>import('./routing-study.mjs')},
      {id:'lecture-clock',title:'U7 講義時脈到達與 H-tree',load:()=>import('./lecture-clock.mjs')},
    ]
  },
  {
    id:'vlsi-test',title:'VLSI 測試與可測試性設計',entry:'vlsi-test-atpg',
    experiments:[
      {id:'timing-test',title:'U5 時間框架與延遲測試',load:()=>import('./timing-test.mjs')},
      {id:'scan',title:'U6 Scan 與邊界掃描',load:()=>import('./scan.mjs')},
      {id:'bist',title:'U7 LFSR、MISR 與壓縮',load:()=>import('./bist.mjs')},
      {id:'memory',title:'U8 March 記憶體測試',load:()=>import('./memory.mjs?v=ram-project-1')},
      {id:'test-summary',title:'U9 綜合測試報告',load:()=>import('./test-summary.mjs')}
    ]
  },
  {
    id:'digital-ic',title:'數位積體電路',entry:'digital-ic-workspace',
    experiments:[
      {id:'u4',title:'U4 組合電路',load:()=>import('./u4.mjs')},
      {id:'u6',title:'U6 實體設計報告',load:()=>import('./u6.mjs')},
      {id:'u7',title:'U7 加減器與壓縮器',load:()=>import('./u7.mjs')},
      {id:'b4-serial',title:'B4 串列存取與延遲緩衝',load:()=>import('./b4-serial.mjs')},
      {id:'b5',title:'B5 陣列乘法器',load:()=>import('./b5.mjs')},
      {id:'c-arch',title:'C 等吞吐功耗比較',load:()=>import('./c-arch.mjs')},
      {id:'c-glitch',title:'C 路徑延遲與毛刺',load:()=>import('./c-glitch.mjs')},
      {id:'c-clock-gate',title:'C 時鐘閘控',load:()=>import('./c-clock-gate.mjs')},
      {id:'c-operand',title:'C 運算元隔離',load:()=>import('./c-operand.mjs')},
      {id:'c-bus-invert',title:'C 匯流排反相編碼',load:()=>import('./c-bus-invert.mjs')},
      {id:'c-fixed-point',title:'C 定點乘法與截位',load:()=>import('./c-fixed-point.mjs')},
      {id:'c-transposed-fir',title:'C 直接式與轉置式 FIR',load:()=>import('./c-transposed-fir.mjs')},
      {id:'c-fir-sharing',title:'C FIR 共享子式',load:()=>import('./c-fir-sharing.mjs')},
      {id:'b4-sram-address',title:'B4 SRAM 列欄選址',load:()=>import('./b4-sram-address.mjs')}
    ]
  }
];

const u2Cases = new Map([
  ['u2','主實驗'],
  ['l11-gate-timing','閘級時序'],
  ['l11-running','多拍占用'],
  ['l11-binding','資源綁定'],
  ['l11-tree','HLS 重排與 MUX'],
  ['l11-linear','線性規劃'],
  ['l11-pareto','設計取捨'],
  ['lecture-binding-graphs','相容圖與 Left-edge']
]);
export function primaryExperiments(course) {
  return course.id!=='vlsi-design'?course.experiments:course.experiments.filter(e=>e.id==='u2'||!u2Cases.has(e.id));
}
export function u2Navigation(config) {
  if(config.course.id!=='vlsi-design'||!u2Cases.has(config.id))return null;
  return config.course.experiments.filter(e=>u2Cases.has(e.id)).map(e=>({id:e.id,title:u2Cases.get(e.id)}));
}

export function availableCourses(courseId) {
  const course=courses.find(item=>item.id===courseId);
  return course?[course]:courses;
}

export function chooseExperiment(available,requested) {
  return available.flatMap(course=>course.experiments.map(experiment=>({...experiment,course})))
    .find(experiment=>experiment.id===requested)??{...available[0].experiments[0],course:available[0]};
}

// Compatibility for old binding links, including saved step and selected view.
export function resolveExperimentEntry(scope,id,params) {
  if(id==='binding-control'&&scope.some(course=>course.id==='vlsi-design')){
    const direct=new URLSearchParams();
    for(const key of ['units','beat']) if(params.has(key)) direct.set(key,params.get(key));
    const raw=params.get('view');
    direct.set('view',['wiring','timing','schedule'].includes(raw)?raw:'wiring');
    return {id:'u2',params:direct};
  }
  return {id,params};
}
