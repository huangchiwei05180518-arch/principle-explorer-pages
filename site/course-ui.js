(()=>{'use strict';
// 領域 > 課程 > 單元 > 文章。單元可只有一篇文章；頁內主題不冒充獨立文章。
const courses=[
{"domain":"工程","id":"vlsi-design","openingQuestion":"同一個設計，如何從行為描述變成可以實作的電路？","title":"VLSI 設計自動化","href":"/principle-explorer-pages/vlsi-design/","preview":{"src":"/principle-explorer-pages/vlsi-design/previews/course.svg","alt":"設計從 RTL 規格經過排程，再比較等價的邏輯實作。"},"units":[{"title":"設計流程與建模","href":"/principle-explorer-pages/vlsi-design/design-flow/","articles":[["/principle-explorer-pages/vlsi-design/representations/","同一顆加法器如何在設計流程中換表示"],["/principle-explorer-pages/vlsi-design/hypergraph/","一條訊號接到三個腳位時，用超圖保留它"],["/principle-explorer-pages/vlsi-design/optimization/","把同一個分割問題寫成 LP、ILP 和 SAT"]]},{"title":"排程與資源綁定","href":"/principle-explorer-pages/vlsi-design/scheduling-and-binding/","articles":[["/principle-explorer-pages/vlsi-design/dfg-asap-alap/","從資料相依圖算出 ASAP、ALAP 與排程餘裕"],["/principle-explorer-pages/vlsi-design/resource-constrained-scheduling/","資源受限排程如何決定 C 在第幾拍執行"],["/principle-explorer-pages/vlsi-design/resource-binding-datapath/","從資源綁定畫出多工器、暫存器和控制訊號"]]},{"title":"布林表示與邏輯最佳化","href":"/principle-explorer-pages/vlsi-design/logic-optimization/","articles":[["/principle-explorer-pages/vlsi-design/robdd/","ROBDD：同一個函數，為什麼圖的大小會變？"],["/principle-explorer-pages/vlsi-design/exact-two-level-cover/","二層精確化簡：從質涵項表找到最小覆蓋"],["/principle-explorer-pages/vlsi-design/espresso/","Espresso：先縮小積項，為什麼有時能化得更小？"],["/principle-explorer-pages/vlsi-design/multilevel-sharing/","多層邏輯最佳化：兩個輸出怎麼共用一段邏輯？"]]},{"title":"技術映射","href":"/principle-explorer-pages/vlsi-design/technology-mapping/","articles":[["/principle-explorer-pages/vlsi-design/cell-matching/","技術映射：用元件庫匹配同一個多工器"],["/principle-explorer-pages/vlsi-design/tree-covering/","樹覆蓋：元件匹配之後，怎麼算出最小成本？"]]},{"title":"分割與平面規劃","href":"/principle-explorer-pages/vlsi-design/partitioning-and-floorplanning/","articles":[["/principle-explorer-pages/vlsi-design/balanced-partition/","平衡分割：如何用 FM 增益移動一個元件？"],["/principle-explorer-pages/vlsi-design/slicing-shape-curves/","切割樹與形狀曲線：沿子樹算出最小外框"],["/principle-explorer-pages/vlsi-design/sequence-pair-annealing/","Sequence pair：把兩列順序算成座標，再走一步退火"]]},{"title":"元件擺放","href":"/principle-explorer-pages/vlsi-design/placement/","articles":[["/principle-explorer-pages/vlsi-design/global-placement-hpwl/","全域擺放與 HPWL：從腳位外框估算線長"],["/principle-explorer-pages/vlsi-design/placement-objectives-congestion/","擺放的目標函數與擁塞：線長相同，為什麼仍可能塞車？"],["/principle-explorer-pages/vlsi-design/placement-legalization/","合法化與細部擺放：先解重疊，再評估小幅移動"]]},{"title":"繞線、時脈與供電","href":"/principle-explorer-pages/vlsi-design/routing-clock-power/","articles":[["/principle-explorer-pages/vlsi-design/global-routing-maze/","全域繞線：用資源圖找路，量出邊容量溢出"],["/principle-explorer-pages/vlsi-design/multi-terminal-steiner/","多端點繞線：以 Steiner 接點共享幹線"],["/principle-explorer-pages/vlsi-design/detailed-routing-tracks/","細部繞線：從通道密度算出軌道數"],["/principle-explorer-pages/vlsi-design/clock-power-routing/","時脈與供電繞線：分別檢查 skew 與 IR drop"]]},{"title":"跨階段診斷","href":"/principle-explorer-pages/vlsi-design/cross-stage-diagnostics/","articles":[["/principle-explorer-pages/vlsi-design/compare-equivalent-flows/","同規格比較：從功能契約到可交付的實體結果"],["/principle-explorer-pages/vlsi-design/physical-report-debugging/","從報告找實體瓶頸：一次只改一項，再重新驗證"]]}]},
{"domain":"工程","id":"vlsi-test","openingQuestion":"通過測試的晶片裡，還會剩多少不良品？","title":"VLSI 測試與可測試性設計","href":"/principle-explorer-pages/vlsi-test/","units":[{"title":"測試、品質與成本","href":"/principle-explorer-pages/vlsi-test/test-quality-cost/","articles":[["/principle-explorer-pages/vlsi-test/production-test/","製造測試要在哪裡判定一顆晶片能出貨"],["/principle-explorer-pages/vlsi-test/quality/","良率、漏測與出貨 DPM 為什麼各用不同分母"],["/principle-explorer-pages/vlsi-test/economics/","追加一道測試值不值得，把同一批的成本攤開"]]},{"title":"邏輯模擬與故障模型","href":"/principle-explorer-pages/vlsi-test/logic-simulation-fault-models/","articles":[["/principle-explorer-pages/vlsi-test/three-valued-simulation/","三值邏輯模擬：同一組輸入怎麼從閘走到輸出？"],["/principle-explorer-pages/vlsi-test/event-driven-strobe/","事件驅動模擬：一條短脈衝會在哪個時刻被取樣？"],["/principle-explorer-pages/vlsi-test/fault-models/","故障模型：卡在線幹和只卡在分支，輸出差在哪裡？"]]},{"title":"故障覆蓋、縮減與模擬","href":"/principle-explorer-pages/vlsi-test/fault-coverage-and-simulation/","articles":[["/principle-explorer-pages/vlsi-test/fault-detection-coverage/","偵測矩陣與故障覆蓋率：每一欄怎麼填？"],["/principle-explorer-pages/vlsi-test/fault-equivalence-dominance/","等價與支配：哪些故障可從 ATPG 清單縮減？"],["/principle-explorer-pages/vlsi-test/fault-simulation-dropping/","故障模擬：從逐次重算到故障丟棄"]]},{"title":"可測性與組合 ATPG","href":"/principle-explorer-pages/vlsi-test/combinational-atpg/","articles":[["/principle-explorer-pages/vlsi-test/scoap/","SCOAP：控制一個值、觀察一個值，各有多難？"],["/principle-explorer-pages/vlsi-test/fault-activation-propagation/","激發與傳播：在多工器上求出能看見故障的向量"],["/principle-explorer-pages/vlsi-test/d-algebra-podem/","D-algebra 與 PODEM：從故障目標反推輸入"],["/principle-explorer-pages/vlsi-test/sat-atpg/","SAT ATPG：把「有一個輸出不同」寫成約束"]]},{"title":"時序 ATPG、延遲測試與診斷","href":"/principle-explorer-pages/vlsi-test/sequential-delay-diagnosis/","articles":[["/principle-explorer-pages/vlsi-test/sequential-atpg-time-frames/","時序 ATPG：展開時間框架，先求可到達的初態"],["/principle-explorer-pages/vlsi-test/transition-delay-testing/","延遲測試：以兩個向量啟動轉換，按時脈取樣"],["/principle-explorer-pages/vlsi-test/fault-dictionary-diagnosis/","故障診斷：用失敗位元比對故障字典"]]},{"title":"DFT、Scan 與邊界掃描","href":"/principle-explorer-pages/vlsi-test/scan-and-boundary-scan/","articles":[["/principle-explorer-pages/vlsi-test/scan-flop-and-atpg/","MUXed-D Scan：讓 ATPG 讀寫正反器狀態"],["/principle-explorer-pages/vlsi-test/scan-shift-capture-unload/","Scan 測試時序：逐拍追蹤 Shift、Capture 和 Unload"],["/principle-explorer-pages/vlsi-test/boundary-scan-and-tap/","邊界掃描與 TAP：從晶片接腳驗證板級連線"]]},{"title":"邏輯 BIST 與測試壓縮","href":"/principle-explorer-pages/vlsi-test/bist-and-compression/","articles":[["/principle-explorer-pages/vlsi-test/lfsr-pattern-generation/","LFSR 測試樣式產生：從回授算週期，從想要的位元反推種子"],["/principle-explorer-pages/vlsi-test/misr-signatures-and-aliasing/","MISR 簽章：逐拍壓縮多路輸出，重現一組混疊"],["/principle-explorer-pages/vlsi-test/test-compression-and-unknowns/","測試壓縮與未知值：保留覆蓋率，查哪些觀測被遮住"]]},{"title":"記憶體測試","href":"/principle-explorer-pages/vlsi-test/memory-test-and-mbist/","articles":[["/principle-explorer-pages/vlsi-test/ram-fault-models/","RAM 故障模型：區分卡死、轉換失敗與鄰位耦合"],["/principle-explorer-pages/vlsi-test/march-memory-testing/","March 記憶體測試：讀懂位址方向，找出第一個失敗操作"],["/principle-explorer-pages/vlsi-test/mbist-controller-and-diagnostics/","MBIST：把 March 操作接到位址、讀寫與失敗記錄"]]},{"title":"綜合驗收與進階測試","href":"/principle-explorer-pages/vlsi-test/advanced-test-capstone/","articles":[["/principle-explorer-pages/vlsi-test/functional-structural-testing/","功能測試與結構測試：先說清楚每組向量證明什麼"],["/principle-explorer-pages/vlsi-test/defect-oriented-timing-power/","缺陷導向測試：從卡死覆蓋率走到時序與功耗限制"],["/principle-explorer-pages/vlsi-test/vlsi-test-capstone/","綜合診斷：在固定故障清單下比較覆蓋、時間與殘餘風險"]]}]},
{"domain":"工程","id":"digital-integrated-circuits","openingQuestion":"晶片怎麼算得對，又怎麼來得及？","title":"數位積體電路","href":"/principle-explorer-pages/digital-integrated-circuits/","units":[{"title":"課程導讀","href":"/principle-explorer-pages/digital-integrated-circuits/overview/","articles":[["/principle-explorer-pages/digital-integrated-circuits/overview/","從四位元加法器看晶片設計"]]},{"title":"MOSFET 與 CMOS 反相器","href":"/principle-explorer-pages/digital-integrated-circuits/inverter/","articles":[["/principle-explorer-pages/digital-integrated-circuits/mosfet-switch/","MOSFET 怎麼當開關"],["/principle-explorer-pages/digital-integrated-circuits/mosfet-current-regions/","從偏壓算出 MOSFET 的電流"],["/principle-explorer-pages/digital-integrated-circuits/inverter-vtc/","從反相器的 VTC 讀雜訊容限"],["/principle-explorer-pages/digital-integrated-circuits/inverter-trip-point-sizing/","從電流平衡設計反相器切換點"],["/principle-explorer-pages/digital-integrated-circuits/inverter-delay/","用同一電路做 DC 與暫態量測"]]},{"title":"CMOS 製程與設計規則","href":"/principle-explorer-pages/digital-integrated-circuits/process-layout/","articles":[["/principle-explorer-pages/digital-integrated-circuits/process-cross-section/","從反相器看製程與剖面"],["/principle-explorer-pages/digital-integrated-circuits/cmos-process-steps/","反相器怎麼一層層做出來"],["/principle-explorer-pages/digital-integrated-circuits/cmos-latch-up/","為什麼井接點太遠會增加 latch-up 風險"],["/principle-explorer-pages/digital-integrated-circuits/layout-rules/","從反相器的版圖理解設計規則"],["/principle-explorer-pages/digital-integrated-circuits/finfet-fin-geometry/","FinFET 的鰭片如何決定等效通道寬度？"],["/principle-explorer-pages/digital-integrated-circuits/finfet-device-current-tradeoffs/","FinFET 的低漏電與高速選項怎麼取捨？"],["/principle-explorer-pages/digital-integrated-circuits/finfet-ring-oscillator/","三段環形振盪器如何量出每級延遲？"],["/principle-explorer-pages/digital-integrated-circuits/finfet-sram-layout/","FinFET 6T SRAM 如何配置鰭片和共享接點？"]]},{"title":"效能估算與邏輯努力","href":"/principle-explorer-pages/digital-integrated-circuits/performance-estimation/","articles":[["/principle-explorer-pages/digital-integrated-circuits/mos-parasitic-capacitance/","從 MOSFET 的尺寸估算寄生電容"],["/principle-explorer-pages/digital-integrated-circuits/rc-estimation/","從反相器的 RC 估算效能"],["/principle-explorer-pages/digital-integrated-circuits/interconnect-rc/","連線也有電阻與電容"],["/principle-explorer-pages/digital-integrated-circuits/interconnect-coupling/","鄰線換一個方向，延遲為什麼變了"],["/principle-explorer-pages/digital-integrated-circuits/logical-effort/","用邏輯努力選反相器級數"],["/principle-explorer-pages/digital-integrated-circuits/branched-gate-sizing/","有分支的路徑如何反推閘尺寸"]]},{"title":"組合電路","href":"/principle-explorer-pages/digital-integrated-circuits/combinational-cmos/","articles":[["/principle-explorer-pages/digital-integrated-circuits/nand-nor/","從導通路徑看懂 NAND 與 NOR"],["/principle-explorer-pages/digital-integrated-circuits/aoi-oai/","從布林式畫出 AOI21 與 OAI21"],["/principle-explorer-pages/digital-integrated-circuits/pseudo-nmos/","Pseudo-NMOS 的低電位由誰決定"],["/principle-explorer-pages/digital-integrated-circuits/dynamic-charge-sharing/","動態節點為什麼會因電荷分享而下沉"],["/principle-explorer-pages/digital-integrated-circuits/domino-cascade/","兩級動態閘直接串接，為什麼會提早放電"],["/principle-explorer-pages/digital-integrated-circuits/transmission-gate-mux/","從傳輸閘到二選一多工器"]]},{"title":"時序電路與 STA 入門","href":"/principle-explorer-pages/digital-integrated-circuits/sequential-timing/","articles":[["/principle-explorer-pages/digital-integrated-circuits/latch-flip-flop/","Latch 與 Flip-Flop 何時取樣"],["/principle-explorer-pages/digital-integrated-circuits/static-transmission-gate-latch/","傳輸閘鎖存器：關門後，誰把原來的值留住？"],["/principle-explorer-pages/digital-integrated-circuits/two-phase-latch-timing/","兩相鎖存器：什麼時候能借時，什麼時候會穿透？"],["/principle-explorer-pages/digital-integrated-circuits/dff-timing-characterization/","正緣暫存器的三個時間：setup、hold 與 clock-to-Q"],["/principle-explorer-pages/digital-integrated-circuits/setup-hold-skew/","用兩個時鐘邊緣理解 Setup 與 Hold"],["/principle-explorer-pages/digital-integrated-circuits/timing-slack/","算出同一條路徑的時序餘裕"]]},{"title":"RTL 到實體設計","href":"/principle-explorer-pages/digital-integrated-circuits/rtl-to-layout/","articles":[["/principle-explorer-pages/digital-integrated-circuits/rtl-netlist/","從 RTL 追到閘級網表"],["/principle-explorer-pages/digital-integrated-circuits/liberty-lef-cell/","標準元件的 Liberty 與 LEF：用同一顆 DFF_X1 對照"],["/principle-explorer-pages/digital-integrated-circuits/sta-report/","用時鐘約束讀懂 STA 報告"],["/principle-explorer-pages/digital-integrated-circuits/sdc-constraints-and-slack/","時序約束 SDC：從時鐘與 I/O 預算讀出 STA 餘裕"],["/principle-explorer-pages/digital-integrated-circuits/pvt-rc-corner-timing/","PVT 與 RC 角落：同一條加法器路徑為何在慢角落超時？"],["/principle-explorer-pages/digital-integrated-circuits/adder-switching-power/","切換活動與功耗：同一批加法，改順序會差多少？"],["/principle-explorer-pages/digital-integrated-circuits/physical-signoff/","從擺放、繞線走到簽核"]]},{"title":"加法器與資料路徑","href":"/principle-explorer-pages/digital-integrated-circuits/arithmetic-datapath/","articles":[["/principle-explorer-pages/digital-integrated-circuits/carry-overflow/","位寬、進位與有號溢位"],["/principle-explorer-pages/digital-integrated-circuits/shared-twos-complement-addsub/","二補數加減器：同一條進位鏈怎麼同時算 A＋B 和 A−B？"],["/principle-explorer-pages/digital-integrated-circuits/carry-lookahead/","逐位進位與群組進位"],["/principle-explorer-pages/digital-integrated-circuits/carry-architecture-tradeoffs/","Carry-skip、carry-select 與並行前綴：三種加速進位的方法"],["/principle-explorer-pages/digital-integrated-circuits/registered-adder/","驗證一拍的四位元註冊加法器"],["/principle-explorer-pages/digital-integrated-circuits/carry-save-compressors/","進位儲存加法器：3:2 壓縮怎麼把三列變成兩列？"],["/principle-explorer-pages/digital-integrated-circuits/unsigned-array-multiplier/","無號陣列乘法器：部分積怎麼對齊？"],["/principle-explorer-pages/digital-integrated-circuits/baugh-wooley-multiplier/","Baugh–Wooley 乘法器：把二補數負權放進陣列"],["/principle-explorer-pages/digital-integrated-circuits/booth-recoding/","Booth 重編碼怎麼把一串 1 改成少數幾項？"],["/principle-explorer-pages/digital-integrated-circuits/booth-partial-product-datapath/","Booth 乘法器的負部分積與資料路徑"],["/principle-explorer-pages/digital-integrated-circuits/canonical-signed-digit-multiplication/","固定係數乘法如何用 CSD 少做一次加減？"],["/principle-explorer-pages/digital-integrated-circuits/modular-rom-multiplication/","模組查表乘法如何用一張小表重組乘積？"],["/principle-explorer-pages/digital-integrated-circuits/logarithmic-table-multiplication/","對數查表乘法如何用 ROM 換取精度？"],["/principle-explorer-pages/digital-integrated-circuits/wallace-dadda-multipliers/","Wallace 與 Dadda 乘法器怎麼壓縮部分積？"],["/principle-explorer-pages/digital-integrated-circuits/carry-save-multiply-accumulate/","乘加器如何把累加值放進壓縮樹？"]]},{"title":"SRAM","href":"/principle-explorer-pages/digital-integrated-circuits/sram/","articles":[["/principle-explorer-pages/digital-integrated-circuits/sram-6t/","6T SRAM 怎麼保持、讀取與寫入"],["/principle-explorer-pages/digital-integrated-circuits/sram-read-write-sizing/","6T SRAM 尺寸比：讀得穩，也要寫得進去"],["/principle-explorer-pages/digital-integrated-circuits/sram-static-noise-margin/","6T SRAM 靜態雜訊容限：怎麼從蝴蝶圖量出 SNM？"],["/principle-explorer-pages/digital-integrated-circuits/sram-8t-read-port/","8T SRAM 獨立讀埠：位線放電，資料為什麼不動？"],["/principle-explorer-pages/digital-integrated-circuits/sram-peripherals/","從位線波形讀懂 SRAM 周邊"],["/principle-explorer-pages/digital-integrated-circuits/serial-access-delay-buffer/","串列存取：移位暫存器與指標式延遲緩衝"]]},{"title":"能量、功耗與工作條件","href":"/principle-explorer-pages/digital-integrated-circuits/power/","articles":[["/principle-explorer-pages/digital-integrated-circuits/switching-energy/","一個充放電週期花多少能量"],["/principle-explorer-pages/digital-integrated-circuits/leakage-pvt/","漏電、短路電流與 PVT"],["/principle-explorer-pages/digital-integrated-circuits/low-power-tradeoffs/","降壓、時鐘閘控與電源閘控"],["/principle-explorer-pages/digital-integrated-circuits/equal-throughput-low-power/","相同吞吐量下，平行化與管線為什麼能降功耗？"],["/principle-explorer-pages/digital-integrated-circuits/dvfs-workload-deadline/","動態電壓與頻率調整（DVFS）：降壓後，工作還能準時做完嗎？"],["/principle-explorer-pages/digital-integrated-circuits/level-shifter/","位準轉換器：低電壓訊號怎麼跨到高電壓域？"]]}]},
{"domain":"資工","id":"systemverilog","openingQuestion":"同一個四位元資料，為什麼有時是 14，有時卻是 −2？","title":"SystemVerilog 設計與驗證","href":"/principle-explorer-pages/systemverilog/","units":[{"title":"讀懂第一個設計","href":"/principle-explorer-pages/systemverilog/units/first-design/","articles":[["/principle-explorer-pages/systemverilog/lessons/modules-and-waves/","模組、測試台與波形"]]},{"title":"用 SystemVerilog 寫 RTL","href":"/principle-explorer-pages/systemverilog/units/rtl/","readingEstimateNote":"（不含選做實作）","articles":[["/principle-explorer-pages/systemverilog/lessons/numbers-and-operators/","數值、位寬與運算"],["/principle-explorer-pages/systemverilog/lessons/arrays-and-types/","陣列與自訂型別"],["/principle-explorer-pages/systemverilog/lessons/routines-and-scope/","函式、工作與名稱範圍"],["/principle-explorer-pages/systemverilog/lessons/combinational/","組合邏輯與分支"],["/principle-explorer-pages/systemverilog/lessons/sequential-fsm/","時序邏輯與有限狀態機"],["/principle-explorer-pages/systemverilog/lessons/directed-sampling/","定向測試與取樣"]]},{"title":"驗證跨拍的資料流","href":"/principle-explorer-pages/systemverilog/units/data-flow/","articles":[["/principle-explorer-pages/systemverilog/lessons/pipeline-scoreboard/","多拍輸出與 Scoreboard"],["/principle-explorer-pages/systemverilog/lessons/ready-valid-buffer/","Ready/Valid 與緩衝器"],["/principle-explorer-pages/systemverilog/lessons/sva/","SVA 斷言與時序規格"],["/principle-explorer-pages/systemverilog/lessons/functional-coverage/","功能覆蓋與補測"]]},{"title":"組成可重用的測試台","href":"/principle-explorer-pages/systemverilog/units/testbench/","articles":[["/principle-explorer-pages/systemverilog/lessons/objects-and-transactions/","類別、物件與交易快照"],["/principle-explorer-pages/systemverilog/lessons/constrained-random/","約束式隨機刺激"],["/principle-explorer-pages/systemverilog/lessons/concurrent-handoff/","並行程序與交易交接"],["/principle-explorer-pages/systemverilog/lessons/interface-testbench/","介面與測試台分工"]]},{"title":"驗證一進二出封包交換器","href":"/principle-explorer-pages/systemverilog/units/packet-switch/","articles":[["/principle-explorer-pages/systemverilog/lessons/packet-model/","封包、約束繼承與快照"],["/principle-explorer-pages/systemverilog/lessons/packet-routing/","封包交換器與停等"],["/principle-explorer-pages/systemverilog/lessons/packet-scoreboard/","多埠監看與封包比對"],["/principle-explorer-pages/systemverilog/lessons/packet-environment/","驗證環境與測試收尾"]]}]},
{"domain":"資工","id":"uvm","openingQuestion":"最後一筆資料已經送出，為什麼測試還不能結束？","title":"UVM 驗證實務","href":"/principle-explorer-pages/uvm/","units":[{"title":"最小 UVM 與測試收尾","href":"/principle-explorer-pages/systemverilog/uvm-completion/","articles":[["/principle-explorer-pages/systemverilog/uvm-completion/","最小 UVM 與測試收尾"]]},{"title":"UVM 設定與介面綁定","href":"/principle-explorer-pages/systemverilog/uvm-config/","articles":[["/principle-explorer-pages/systemverilog/uvm-config/","UVM 設定與介面綁定"]]},{"title":"UVM 主動與被動代理","href":"/principle-explorer-pages/systemverilog/uvm-agent/","articles":[["/principle-explorer-pages/systemverilog/uvm-agent/","UVM 主動與被動代理"]]},{"title":"UVM Factory 與覆寫範圍","href":"/principle-explorer-pages/systemverilog/uvm-factory/","articles":[["/principle-explorer-pages/systemverilog/uvm-factory/","UVM Factory 與覆寫範圍"]]},{"title":"UVM 分析 FIFO 與消費完成","href":"/principle-explorer-pages/systemverilog/uvm-analysis-fifo/","articles":[["/principle-explorer-pages/systemverilog/uvm-analysis-fifo/","UVM 分析 FIFO 與消費完成"]]},{"title":"交易、虛擬序列與驗證環境","href":"/principle-explorer-pages/uvm/stimulus/","articles":[["/principle-explorer-pages/uvm/transactions/","UVM 交易與回應｜從送出要求到取得結果"],["/principle-explorer-pages/uvm/virtual-sequences/","UVM 虛擬序列｜協調資料與下游控制"],["/principle-explorer-pages/uvm/environment-phases/","UVM 驗證環境與階段｜建立、接線與收尾"]]},{"title":"資料比對、覆蓋回歸與暫存器模型","href":"/principle-explorer-pages/uvm/verification/","articles":[["/principle-explorer-pages/uvm/scoreboard-reset/","UVM Scoreboard 與重設｜逐筆核對資料"],["/principle-explorer-pages/uvm/coverage-regression/","UVM 覆蓋率與回歸｜用三個情境驗收"],["/principle-explorer-pages/uvm/register-model/","UVM RAL 暫存器模型｜分清意圖、匯流排與鏡像"]]}]},
{domain:'資工',id:'web-programming',openingQuestion:'怎麼把一個文字檔做成活動網頁，讓人找到集合時間和地點？',title:'網頁程式設計',href:'/principle-explorer-pages/web-programming/',units:[{title:'第一個網站',href:'/principle-explorer-pages/web-programming/units/first-site/',articles:[['/principle-explorer-pages/web-programming/first-site/','HTML 文件結構與超連結'],['/principle-explorer-pages/web-programming/images-forms/','HTML 圖片、替代文字與表單欄位']]},{title:'手機與桌面排版',href:'/principle-explorer-pages/web-programming/units/css-foundations/',articles:[['/principle-explorer-pages/web-programming/css-foundations/','CSS 選擇器與盒模型'],['/principle-explorer-pages/web-programming/flex-grid/','響應式排版：Flexbox 與 CSS Grid']]},{title:'操作與狀態',href:'/principle-explorer-pages/web-programming/units/events-state/',articles:[['/principle-explorer-pages/web-programming/events-state/','JavaScript 事件處理與頁面狀態'],['/principle-explorer-pages/web-programming/arrays-loops/','JavaScript 陣列、迴圈與清單呈現'],['/principle-explorer-pages/web-programming/input-validation/','輸入驗證與函式回傳值'],['/principle-explorer-pages/web-programming/stable-identity/','清單項目的識別碼、刪除與復原'],['/principle-explorer-pages/web-programming/checklist-project/','清單實作：新增、勾選與刪除']]},{title:'網站如何取得資料',href:'/principle-explorer-pages/web-programming/units/http-messages/',articles:[['/principle-explorer-pages/web-programming/http-messages/','HTTP 請求、回應與狀態碼'],['/principle-explorer-pages/web-programming/data-waiting/','JSON 資料驗證與載入狀態'],['/principle-explorer-pages/web-programming/promises-await/','非同步流程：Promise 與 async/await'],['/principle-explorer-pages/web-programming/fetch-data/','Fetch API：讀取與驗證 JSON'],['/principle-explorer-pages/web-programming/cancel-requests/','非同步請求的取消、逾時與回應順序'],['/principle-explorer-pages/web-programming/data-workshop/','非同步資料讀取器的實作與測試']]},{title:'資料要留在哪裡',href:'/principle-explorer-pages/web-programming/browser-storage/',articles:[['/principle-explorer-pages/web-programming/browser-storage/','瀏覽器儲存：以 localStorage 保存草稿']]},{title:'跨來源與安全邊界',href:'/principle-explorer-pages/web-programming/origin-boundaries/',articles:[['/principle-explorer-pages/web-programming/origin-boundaries/','同源政策與跨來源資源共享（CORS）']]},{title:'Python服務邏輯',href:'/principle-explorer-pages/web-programming/python-service/',articles:[['/principle-explorer-pages/web-programming/python-service/','Python 服務邏輯與輸入驗證']]},{title:'本機HTTP服務',href:'/principle-explorer-pages/web-programming/local-http/',articles:[['/principle-explorer-pages/web-programming/local-http/','Python 本機 HTTP 服務']]},{title:'Django 路由與模板',href:'/principle-explorer-pages/web-programming/units/django-routes/',articles:[['/principle-explorer-pages/web-programming/django-routes/','Django 專案結構、路由與檢視函式'],['/principle-explorer-pages/web-programming/django-templates/','Django 模板與動態 HTML']]},{title:'Django 資料保存',href:'/principle-explorer-pages/web-programming/units/django-sqlite/',articles:[['/principle-explorer-pages/web-programming/django-sqlite/','Django 模型、資料庫遷移與 SQLite'],['/principle-explorer-pages/web-programming/django-forms/','Django 表單驗證與資料儲存']]}]},
{domain:'材料科學',id:'materials-foundations',openingQuestion:'把一整排原子向右移，怎麼知道它和原來的排列相同？',title:'材料科學基礎',href:'/principle-explorer-pages/materials/structure-course/',units:[{title:'晶體結構與對稱',href:'/principle-explorer-pages/materials/crystal-structure/',articles:[['/principle-explorer-pages/materials/crystal-basics/','晶體結構：晶格、基底與晶胞'],['/principle-explorer-pages/materials/depth/','晶胞幾何：配位數、堆積率與分率座標'],['/principle-explorer-pages/materials/structure/','密堆積結構與晶格分類'],['/principle-explorer-pages/materials/indices/','晶向與晶面指數'],['/principle-explorer-pages/materials/plane-spacing/','晶面間距：立方晶格的計算'],['/principle-explorer-pages/materials/orthogonal-plane-spacing/','直角晶胞的晶面間距'],['/principle-explorer-pages/materials/primitive/','原始胞與 Wigner–Seitz 胞'],['/principle-explorer-pages/materials/interstitial/','晶體間隙、占位率與化學式'],['/principle-explorer-pages/materials/symmetry/','對稱操作、座標變換與點群'],['/principle-explorer-pages/materials/glide-screw/','滑移面與螺旋軸'],['/principle-explorer-pages/materials/hcp-holes/','六方密堆積的四面體孔與八面體孔']]},{title:'原子與材料鍵結',href:'/principle-explorer-pages/materials/bonding/',articles:[['/principle-explorer-pages/materials/bonding/equilibrium.html','原子間位能曲線：鍵長、鍵能與鍵剛性'],['/principle-explorer-pages/materials/bonding/valence.html','電子組態與價電子'],['/principle-explorer-pages/materials/bonding/overlap.html','分子軌域：成鍵軌域、反鍵軌域與鍵級'],['/principle-explorer-pages/materials/bonding/polarity.html','極性共價鍵與分子偶極'],['/principle-explorer-pages/materials/bonding/ionic.html','離子晶體的配位數與靜電能'],['/principle-explorer-pages/materials/bonding/carbon.html','碳的共價結構：鑽石與石墨'],['/principle-explorer-pages/materials/bonding/metal.html','金屬鍵、電子離域與導電性'],['/principle-explorer-pages/materials/bonding/secondary.html','分子間作用力：氫鍵、偶極作用與色散力']]},{title:'晶體缺陷與微結構',href:'/principle-explorer-pages/materials/defects/',articles:[['/principle-explorer-pages/materials/defects/vacancies.html','晶格空位與平衡空位分率'],['/principle-explorer-pages/materials/defects/edge.html','刃差排與滑移'],['/principle-explorer-pages/materials/defects/grains.html','晶界與滑移傳遞'],['/principle-explorer-pages/materials/defects/grain-size.html','晶粒尺寸與 Hall–Petch 關係'],['/principle-explorer-pages/materials/defects/cold-work.html','冷加工與加工硬化'],['/principle-explorer-pages/materials/defects/annealing.html','退火：回復與再結晶'],['/principle-explorer-pages/materials/defects/growth.html','晶粒成長與晶界遷移']]},{title:'原子擴散',href:'/principle-explorer-pages/materials/diffusion/',articles:[['/principle-explorer-pages/materials/diffusion/jumps.html','原子跳遷、擴散通量與費克第一定律'],['/principle-explorer-pages/materials/diffusion/profile.html','費克第二定律與濃度剖面'],['/principle-explorer-pages/materials/diffusion/temperature.html','擴散係數的溫度依賴與活化能']]},{title:'非晶、聚合物與液晶',href:'/principle-explorer-pages/materials/order/',articles:[['/principle-explorer-pages/materials/order/silica.html','石英與玻璃：短程有序與長程有序'],['/principle-explorer-pages/materials/order/polymer.html','半結晶聚合物與結晶度'],['/principle-explorer-pages/materials/order/nematic.html','向列型液晶的取向有序']]},{title:'材料性質與選材',href:'/principle-explorer-pages/materials/selection/',articles:[['/principle-explorer-pages/materials/selection/tie-rod.html','拉桿選材：剛性限制下的質量比較'],['/principle-explorer-pages/materials/selection/bimetal.html','熱膨脹係數與雙金屬片彎曲'],['/principle-explorer-pages/materials/selection/stiffness-yield.html','彈性模數、降伏強度與永久應變'],['/principle-explorer-pages/materials/selection/tensile-toughness.html','拉伸韌性與應力–應變曲線'],['/principle-explorer-pages/materials/selection/fatigue-cycles.html','金屬疲勞與 S–N 曲線'],['/principle-explorer-pages/materials/selection/notch-crack.html','應力集中、裂紋與斷裂韌性'],['/principle-explorer-pages/materials/selection/creep-relaxation.html','潛變與應力鬆弛']],extensionLabel:'單元練習',extensions:[['/principle-explorer-pages/materials/selection/four-records.html','選材實作：拉伸、疲勞與斷裂試驗判讀']]}]},
{domain:'材料科學',id:'materials-thermodynamics',openingQuestion:'把一塊金屬送進爐子，要算它吸了多少熱，該從哪裡畫出邊界？',title:'材料熱力學',href:'/principle-explorer-pages/materials/thermodynamics-course/',units:[{title:'能量與第一定律',href:'/principle-explorer-pages/materials/thermodynamics/',articles:[['/principle-explorer-pages/materials/thermodynamics/lesson-1.html','熱力學系統、狀態與過程'],['/principle-explorer-pages/materials/thermodynamics/lesson-2.html','內能、熱、功與熱力學第一定律'],['/principle-explorer-pages/materials/thermodynamics/lesson-3.html','定容熱容量、定壓熱容量與焓'],['/principle-explorer-pages/materials/thermodynamics/lesson-4.html','熱力學路徑與能量收支']]},{title:'熱機與第二定律',href:'/principle-explorer-pages/materials/second-law/',articles:[['/principle-explorer-pages/materials/second-law/lesson-1.html','熱力學第二定律與卡諾熱機效率'],['/principle-explorer-pages/materials/second-law/lesson-2.html','熵變與熱交換的方向'],['/principle-explorer-pages/materials/second-law/lesson-3.html','自由能與熱力學平衡判準'],['/principle-explorer-pages/materials/second-law/lesson-4.html','固液相平衡與熔點'],['/principle-explorer-pages/materials/second-law/lesson-5.html','克拉佩龍方程與熔點的壓力依賴']]},{title:'化學勢、混合與兩相平衡',href:'/principle-explorer-pages/materials/mixture-equilibrium/',articles:[["/principle-explorer-pages/materials/mixture-equilibrium/chemical-potential/","偏莫耳量與化學勢"],["/principle-explorer-pages/materials/mixture-equilibrium/ideal-solution/","理想溶液的混合自由能"],["/principle-explorer-pages/materials/mixture-equilibrium/common-tangent/","共切線與槓桿法"]]},{title:'活度與正規溶液',href:'/principle-explorer-pages/materials/solution-models/',articles:[["/principle-explorer-pages/materials/solution-models/activity/","活度與活度係數"],["/principle-explorer-pages/materials/solution-models/regular-solution/","正規溶液與自由能曲率"]]},{title:'亞穩與旋節分解',href:'/principle-explorer-pages/materials/phase-stability/',articles:[["/principle-explorer-pages/materials/phase-stability/binodal-and-spinodal/","亞穩、旋節與共存界線"]],labs:[{"href":"/principle-explorer-pages/materials/phase-stability/regular-solution-lab/","title":"相圖 Lab：共切線與相分率","summary":"固定組成，切換 700 K 與 1150 K，看共切線、旋節和相分率如何改變。"}]},{title:'二元相圖與三相反應',href:'/principle-explorer-pages/materials/binary-phase-diagrams/',articles:[["/principle-explorer-pages/materials/binary-phase-diagrams/tie-lines/","讀二元相圖與繫線"],["/principle-explorer-pages/materials/binary-phase-diagrams/eutectic-and-peritectic/","共晶、包晶與相律"]]},{title:'從量測到相圖',href:'/principle-explorer-pages/materials/phase-diagram-assessment/',articles:[["/principle-explorer-pages/materials/phase-diagram-assessment/calphad/","從量測到相圖：CALPHAD"]]}]},
{domain:'數學',id:'discrete-math',openingQuestion:'看見一個成立的例子，就能說它對所有數都成立嗎？',title:'離散數學',href:'/principle-explorer-pages/mathematics/discrete-math/',units:[{title:'邏輯與證明',href:'/principle-explorer-pages/mathematics/logic-proof/',articles:[['/principle-explorer-pages/logic/propositions/','命題與條件句'],['/principle-explorer-pages/logic/quantifiers/','量詞與否定'],['/principle-explorer-pages/logic/proof-methods/','證明方法'],['/principle-explorer-pages/logic/induction/','數學歸納法'],['/principle-explorer-pages/logic/depth.html','命題邏輯的語法、語意與形式推導'],['/principle-explorer-pages/logic/normal.html','推論的可靠性、正規形式與歸結']]},{title:'集合',href:'/principle-explorer-pages/mathematics/sets/',articles:[['/principle-explorer-pages/mathematics/sets/','集合運算與集合相等的證明']]},{title:'關係與分類',href:'/principle-explorer-pages/mathematics/units/relations/',articles:[['/principle-explorer-pages/mathematics/relations/','等價關係、等價類與集合分割'],['/principle-explorer-pages/mathematics/partial-orders/','偏序關係與可比較性']]},{title:'函數與映射',href:'/principle-explorer-pages/mathematics/functions/',articles:[['/principle-explorer-pages/mathematics/functions/','函數與映射：單射、滿射與雙射']]},{title:'有限計數',href:'/principle-explorer-pages/mathematics/units/counting/',articles:[['/principle-explorer-pages/mathematics/counting/','有限計數：加法、乘法與雙射'],['/principle-explorer-pages/mathematics/permutations/','排列與組合'],['/principle-explorer-pages/mathematics/stars-bars/','重複選取與隔板雙射'],['/principle-explorer-pages/mathematics/binomial/','二項式定理與組合恆等式'],['/principle-explorer-pages/mathematics/inclusion-exclusion/','容斥原理'],['/principle-explorer-pages/mathematics/pigeonhole/','鴿籠原理']]},{title:'機率入門',href:'/principle-explorer-pages/mathematics/units/probability/',optional:true,articles:[['/principle-explorer-pages/mathematics/finite-probability/','有限樣本空間與等可能機率'],['/principle-explorer-pages/mathematics/conditional-probability/','條件機率'],['/principle-explorer-pages/mathematics/independent-events/','獨立事件與互斥事件'],['/principle-explorer-pages/mathematics/random-variables/','離散隨機變數與機率分布'],['/principle-explorer-pages/mathematics/expectation/','離散隨機變數的期望值與線性性'],['/principle-explorer-pages/mathematics/variance/','變異數與標準差'],['/principle-explorer-pages/mathematics/covariance/','共變異數與總和的變異數'],['/principle-explorer-pages/mathematics/correlation/','皮爾森相關係數'],['/principle-explorer-pages/mathematics/conditional-expectation/','條件期望與全期望定律'],['/principle-explorer-pages/mathematics/tail-probability/','全機率定律與尾端機率']]},{title:'遞迴關係與數學歸納',href:'/principle-explorer-pages/mathematics/units/recurrence/',articles:[['/principle-explorer-pages/mathematics/recurrence/','遞迴關係、初始條件與數學歸納法'],['/principle-explorer-pages/mathematics/memoization/','遞迴計算：記憶化與由小到大填表'],['/principle-explorer-pages/mathematics/recurrence-formula/','一階線性遞迴與等比求和'],['/principle-explorer-pages/mathematics/second-order/','二階線性齊次遞迴與特徵方程'],['/principle-explorer-pages/mathematics/forced-recurrence/','常數項非齊次遞迴與變數平移'],['/principle-explorer-pages/mathematics/generating-functions/','生成函數與組合計數']]},{title:'圖論入門：圖的結構與連通',href:'/principle-explorer-pages/mathematics/units/graphs/',articles:[['/principle-explorer-pages/mathematics/graph-basics/','圖的頂點、邊、路徑與連通性'],['/principle-explorer-pages/mathematics/graph-bridges/','圖的橋與迴路'],['/principle-explorer-pages/mathematics/graph-trees/','樹與生成樹'],['/principle-explorer-pages/mathematics/graph-bipartite/','二分圖、二著色與奇迴路'],['/principle-explorer-pages/mathematics/graph-planar/','平面圖與歐拉公式'],['/principle-explorer-pages/mathematics/graph-nonplanar/','非平面圖與邊數上界'],['/principle-explorer-pages/mathematics/graph-euler-trails/','歐拉路徑與歐拉迴路'],['/principle-explorer-pages/mathematics/graph-coloring/','圖著色：怎麼證明顏色已經最少？'],['/principle-explorer-pages/mathematics/graph-matching/','二分圖匹配與霍爾定理'],['/principle-explorer-pages/mathematics/graph-dag-scheduling/','有向無環圖與排程']],extensions:[['/principle-explorer-pages/mathematics/graph-hamilton-paths/','Hamilton 路徑與迴路：刪點後怎麼判斷無解？']]},{title:'狀態機與正確性',href:'/principle-explorer-pages/mathematics/units/state-machines/',optional:true,articles:[['/principle-explorer-pages/mathematics/state-machines/','狀態機：可達性、不變量與終止'],['/principle-explorer-pages/mathematics/stable-matching/','穩定配對：延遲接受法與阻擋配對']]},{title:'求和與成長估計',href:'/principle-explorer-pages/mathematics/units/sums-growth/',optional:true,articles:[['/principle-explorer-pages/mathematics/geometric-series/','等比級數與加權和：先算有限和，再取極限'],['/principle-explorer-pages/mathematics/sums-growth/','調和和的積分估計與有限雙重求和'],['/principle-explorer-pages/mathematics/factorial-stirling/','階乘取對數與 Stirling 近似']]}]},
{"domain":"數學","id":"combinatorics","openingQuestion":"同樣六格放三個 1，為什麼換個限制就有不同的數法？","title":"組合數學","href":"/principle-explorer-pages/mathematics/combinatorics/","units":[{"title":"受限字串與格點路徑","href":"/principle-explorer-pages/mathematics/combinatorics/restricted-strings-and-paths/","articles":[["/principle-explorer-pages/mathematics/combinatorics/restricted-binary-strings/","固定個數的受限字串"],["/principle-explorer-pages/mathematics/combinatorics/lattice-path-reflection/","第一次越界與 Catalan 數"],["/principle-explorer-pages/mathematics/combinatorics/double-counting-and-binomial-identities/","六格選取的雙重計數與係數卷積"]]},{"title":"容斥、錯排與滿射","href":"/principle-explorer-pages/mathematics/combinatorics/inclusion-exclusion/","articles":[["/principle-explorer-pages/mathematics/combinatorics/derangements-by-violations/","四人交換名牌，有幾種方式讓每個人都拿錯？"],["/principle-explorer-pages/mathematics/combinatorics/surjections-by-missing-labels/","四人分到三組，怎麼扣掉沒開成的組？"]]},{"title":"受限結構的普通生成函數","href":"/principle-explorer-pages/mathematics/combinatorics/ordinary-generating-functions/","articles":[["/principle-explorer-pages/mathematics/combinatorics/binary-strings-generating-function/","六格放三個 1，怎麼從生成函數讀出 4？"],["/principle-explorer-pages/mathematics/combinatorics/catalan-first-return/","一條合法路徑，第一次回到邊界時怎麼拆？"]]},{"title":"整數分拆與部件限制","href":"/principle-explorer-pages/mathematics/combinatorics/integer-partitions-unit/","articles":[["/principle-explorer-pages/mathematics/combinatorics/integer-partitions/","把 6 拆成幾份，怎麼知道沒有重數？"],["/principle-explorer-pages/mathematics/combinatorics/odd-and-distinct-parts/","只用奇數拆 6，為什麼和每個數只用一次一樣多？"]]},{"title":"標號分組與指數生成函數","href":"/principle-explorer-pages/mathematics/combinatorics/labelled-structures/","articles":[["/principle-explorer-pages/mathematics/combinatorics/stirling-and-bell/","擦掉組名後，四個人有幾種分法？"],["/principle-explorer-pages/mathematics/combinatorics/labelled-exponential-generating-functions/","用生成函數分人時，分母的階乘在數什麼？"]]},{"title":"旋轉等價與 Burnside 引理","href":"/principle-explorer-pages/mathematics/combinatorics/rotation-equivalence/","articles":[["/principle-explorer-pages/mathematics/combinatorics/rotation-orbits-and-burnside/","四顆珠轉一圈，為什麼不能直接除以四？"],["/principle-explorer-pages/mathematics/combinatorics/cycle-index-and-fixed-colorings/","循環指標：用置換循環數固定著色"],["/principle-explorer-pages/mathematics/combinatorics/polya-color-inventory/","Pólya 計數：指定用色量與反射"]]},{"title":"偏序與反鏈","href":"/principle-explorer-pages/mathematics/combinatorics/posets-and-antichains/","articles":[["/principle-explorer-pages/mathematics/combinatorics/posets-hasse-chains/","偏序、Hasse 圖與鏈反鏈"],["/principle-explorer-pages/mathematics/combinatorics/dilworth-chain-partition/","Dilworth 定理與最少鏈分割"],["/principle-explorer-pages/mathematics/combinatorics/sperner-and-lym/","Sperner 定理與 LYM 不等式"]]},{"title":"從計數模型解線性遞迴","href":"/principle-explorer-pages/mathematics/combinatorics/counting-recurrences/","articles":[["/principle-explorer-pages/mathematics/combinatorics/two-state-recurrence-cycle-colorings/","兩狀態遞迴與環的著色"],["/principle-explorer-pages/mathematics/combinatorics/repeated-roots-and-generating-functions/","線性遞迴的重根與生成函數"]]},{"title":"機率法的存在證明","href":"/principle-explorer-pages/mathematics/combinatorics/probabilistic-method/","articles":[["/principle-explorer-pages/mathematics/combinatorics/probabilistic-method-average-cut/","機率法的平均證明：隨機分組與割"],["/principle-explorer-pages/mathematics/combinatorics/first-moment-ramsey-bound/","第一矩方法：避開單色完全子圖"]]}]},
{"domain":"數學","id":"probability","openingQuestion":"看到一個封包之後，對網路負載的判斷會怎麼變？","title":"機率","href":"/principle-explorer-pages/mathematics/probability/","units":[{"title":"樣本空間、條件與獨立","href":"/principle-explorer-pages/mathematics/probability/model-and-conditioning/","articles":[["/principle-explorer-pages/mathematics/bayes-traffic/","看到封包，能判斷目前的負載嗎？"],["/principle-explorer-pages/mathematics/probability/joint-and-pairwise-independence/","每兩個旗標都獨立，三個也會獨立嗎？"]]},{"title":"離散隨機變數與動差","href":"/principle-explorer-pages/mathematics/probability/discrete-counts/","articles":[["/principle-explorer-pages/mathematics/geometric-waiting/","固定時槽數，或等到第一次到達？"],["/principle-explorer-pages/mathematics/probability/mgf-and-binomial-sums/","不列出 2ⁿ 種結果，也能看出總和的分布嗎？"]]},{"title":"連續分布與等待時間","href":"/principle-explorer-pages/mathematics/probability/continuous-waiting/","articles":[["/principle-explorer-pages/mathematics/exponential-waiting-time/","指數分布與無記憶性"],["/principle-explorer-pages/mathematics/probability/cdf-with-atoms/","等待時間的 CDF 可以同時有跳躍和斜坡嗎？"]]},{"title":"聯合分布、變換與卷積","href":"/principle-explorer-pages/mathematics/probability/joint-distributions/","articles":[["/principle-explorer-pages/mathematics/joint-density-and-convolution/","連續聯合分布與卷積"],["/principle-explorer-pages/mathematics/probability/summing-preimages/","把一個數平方，為什麼得算兩條路？"],["/principle-explorer-pages/mathematics/probability/zero-covariance-dependent/","誤差的正負抵銷後，為什麼平方還是離不開它？"],["/principle-explorer-pages/mathematics/probability/continuous-bayes-from-density/","讀值恰好是 1 秒，機率為零還能更新嗎？"],["/principle-explorer-pages/mathematics/probability/joint-normal-and-uncorrelated/","兩個讀值都是常態，零相關何時等於獨立？"]]},{"title":"條件期望與全變異","href":"/principle-explorer-pages/mathematics/probability/conditional-mean-and-variance/","articles":[["/principle-explorer-pages/mathematics/total-variance/","全變異數定律"],["/principle-explorer-pages/mathematics/probability/random-sum-and-total-variance/","每批送幾包也不固定，總量怎麼算？"]]},{"title":"尾端界、大數法則與常態近似","href":"/principle-explorer-pages/mathematics/probability/tail-bounds-and-limits/","articles":[["/principle-explorer-pages/mathematics/binomial-tail-comparison/","同一個尾端事件，為什麼有三個數字？"],["/principle-explorer-pages/mathematics/probability/lln-and-clt/","樣本比例會集中，放大後為什麼還有波動？"]]},{"href":"/principle-explorer-pages/mathematics/probability/parameter-inference/","title":"從抽樣走向參數推論","articles":[["/principle-explorer-pages/mathematics/probability/bayesian-parameter-estimation/","五次量測三次越界，下一次的機率是多少？"],["/principle-explorer-pages/mathematics/probability/estimator-sampling-error/","估計比例時，為什麼不能只報一個數？"],["/principle-explorer-pages/mathematics/probability/confidence-interval-for-proportion/","同樣三成越界，40 段和 400 段有多大差別？"],["/principle-explorer-pages/mathematics/probability/exact-binomial-test/","十段有四段越界，有足夠證據說設備變差嗎？"]]}]},
{"domain":"數學","id":"stochastic-processes","openingQuestion":"每格有封包的機率一樣，為什麼有的會成串到達？","title":"隨機過程","href":"/principle-explorer-pages/mathematics/stochastic-processes/","units":[{"title":"樣本路徑與時間依賴","href":"/principle-explorer-pages/mathematics/stochastic-processes/time-dependence/","articles":[["/principle-explorer-pages/mathematics/stochastic-processes/lessons/sample-paths/","一條樣本路徑，某一刻的許多結果"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/same-marginals-different-paths/","每格都是四分之一，封包怎麼會成串？"]]},{"title":"伯努利過程與隨機漫步","href":"/principle-explorer-pages/mathematics/stochastic-processes/discrete-processes/","articles":[["/principle-explorer-pages/mathematics/stochastic-processes/lessons/bernoulli-and-random-walk/","同一串到達，怎麼走出兩條路徑？"]]},{"title":"Poisson 過程與連續到達","href":"/principle-explorer-pages/mathematics/stochastic-processes/continuous-arrivals/","articles":[["/principle-explorer-pages/mathematics/stochastic-processes/lessons/poisson-arrivals/","連續時間的封包到達，怎麼數也怎麼等？"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/poisson-splitting-and-superposition/","Poisson 過程的獨立分流與合併"]]},{"title":"離散時間 Markov 鏈","href":"/principle-explorer-pages/mathematics/stochastic-processes/discrete-markov-chains/","articles":[["/principle-explorer-pages/mathematics/stochastic-processes/lessons/markov-state-and-stationarity/","只看現在的狀態，怎麼預測下一格？"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/absorption-probability-and-time/","吸收機率與平均吸收時間"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/markov-return-and-period/","Markov 鏈的重返、週期與分布收斂"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/stationary-flow-and-reversibility/","詳細平衡與 Markov 鏈的可逆性"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/hidden-markov-models/","隱藏馬可夫鏈：前向、後向與最佳路徑"]]},{"title":"連續時間 Markov 鏈與佇列","href":"/principle-explorer-pages/mathematics/stochastic-processes/continuous-markov-chains/","articles":[["/principle-explorer-pages/mathematics/stochastic-processes/lessons/continuous-markov-and-queues/","封包進來、送走，佇列長度在哪裡停得久？"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/kolmogorov-forward-equation/","連續時間 Markov 鏈的前向方程"]]},{"title":"更新過程與長期報酬","href":"/principle-explorer-pages/mathematics/stochastic-processes/renewal-processes/","articles":[["/principle-explorer-pages/mathematics/stochastic-processes/lessons/renewal-counting-and-rate/","更新過程的計數與長期速率"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/renewal-equation/","更新方程與有限時間的平均次數"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/renewal-reward-and-inspection/","更新報酬與檢查悖論"]]},{"title":"鞅與 Brownian 運動","href":"/principle-explorer-pages/mathematics/stochastic-processes/martingales-and-brownian-motion/","articles":[["/principle-explorer-pages/mathematics/stochastic-processes/lessons/martingales-and-conditional-expectation/","離散時間鞅與條件期望"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/brownian-motion-and-increments/","Brownian 運動的增量與協方差"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/brownian-bridge-and-conditioning/","Brownian 橋與給定終點的條件分布"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/brownian-hitting-and-reflection/","Brownian 運動的首達時間與反射原理"]]},{"title":"平穩性與延遲相關","href":"/principle-explorer-pages/mathematics/stochastic-processes/stationarity/","articles":[["/principle-explorer-pages/mathematics/stochastic-processes/lessons/stationarity-and-lag/","把時間窗往後移，什麼會保持一樣？"]]},{"href":"/principle-explorer-pages/mathematics/stochastic-processes/linear-filtering-and-estimation/","title":"線性濾波與估計","articles":[["/principle-explorer-pages/mathematics/stochastic-processes/lessons/lti-correlation-and-spectrum/","寬平穩訊號通過 LTI 系統的相關與頻譜"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/finite-window-lmmse/","有噪時間序列的有限窗線性估計"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/noncausal-wiener-smoothing/","非因果 Wiener 平滑與頻率權重"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/causal-wiener-hopf/","因果 Wiener–Hopf：只能看現在和過去"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/wiener-whitening-and-factorization/","頻譜因式分解：白化後只留下可用的時間格"],["/principle-explorer-pages/mathematics/stochastic-processes/lessons/periodogram-window-and-variance/","週期圖：有限資料的功率譜怎麼估？"]]},{"title":"從延遲相關到功率頻譜","href":"/principle-explorer-pages/mathematics/stochastic-processes/signal-spectrum/","articles":[["/principle-explorer-pages/mathematics/stochastic-processes/lessons/white-noise-and-power-spectrum/","兩點平均怎麼消掉每格交替的訊號？"]],"optional":true}]},
{"domain":"數學","id":"graph-theory","openingQuestion":"一座校園的每條路都能繞行，為什麼一關中庭就分成兩塊？","title":"圖論","href":"/principle-explorer-pages/mathematics/graph-theory/","units":[{"title":"度數與圖的結構","href":"/principle-explorer-pages/mathematics/graph-theory/degrees-and-structure/","articles":[["/principle-explorer-pages/mathematics/graph-theory/havel-hakimi-degree-sequences/","度數序列與 Havel–Hakimi 判準"],["/principle-explorer-pages/mathematics/graph-theory/graph-isomorphism-and-invariants/","圖同構與結構不變量"],["/principle-explorer-pages/mathematics/graph-theory/ore-dirac-hamilton-cycles/","Ore 與 Dirac 定理：Hamilton 迴路的充分條件"]]},{"title":"生成樹與計數","href":"/principle-explorer-pages/mathematics/graph-theory/spanning-trees-and-counting/","articles":[["/principle-explorer-pages/mathematics/graph-theory/spanning-trees-by-edge-cases/","生成樹計數：依一條邊分情況"],["/principle-explorer-pages/mathematics/graph-theory/prufer-codes-and-cayley/","Prüfer 編碼與 Cayley 的標號樹公式"],["/principle-explorer-pages/mathematics/graph-theory/matrix-tree-theorem/","矩陣樹定理：由行列式計數生成樹"]]},{"title":"割點與連通度","href":"/principle-explorer-pages/mathematics/graph-theory/cuts-and-connectivity/","articles":[["/principle-explorer-pages/mathematics/graph-theory/cut-vertices/","割點與連通分量"],["/principle-explorer-pages/mathematics/graph-theory/blocks/","區塊與割點"],["/principle-explorer-pages/mathematics/graph-theory/connectivity/","點割、邊割與連通度"]]},{"title":"有向圖與強連通","href":"/principle-explorer-pages/mathematics/graph-theory/directed-connectivity/","articles":[["/principle-explorer-pages/mathematics/graph-theory/directed-reachability/","有向可達、弱連通與強連通"],["/principle-explorer-pages/mathematics/graph-theory/strongly-connected-components/","強連通分量與凝聚圖"]]},{"title":"不相交路徑與 Menger 定理","href":"/principle-explorer-pages/mathematics/graph-theory/disjoint-paths/","articles":[["/principle-explorer-pages/mathematics/graph-theory/local-separators/","兩條路共用一個中庭，算不算兩條？"],["/principle-explorer-pages/mathematics/graph-theory/edge-menger/","最少封幾條路，等於最多幾條備援路"],["/principle-explorer-pages/mathematics/graph-theory/vertex-menger/","共用中庭時，怎麼讓每個地點只通過一條路？"]]},{"title":"匹配與頂點覆蓋","href":"/principle-explorer-pages/mathematics/graph-theory/matching-and-cover/","articles":[["/principle-explorer-pages/mathematics/graph-theory/augmenting-paths/","配對到再也加不進去，為什麼可能還不夠多？"],["/principle-explorer-pages/mathematics/graph-theory/konig-vertex-cover/","用兩個點蓋住四條邊，怎麼證明已經最少？"]]},{"title":"因子分解與邊著色","href":"/principle-explorer-pages/mathematics/graph-theory/factors-and-edge-coloring/","articles":[["/principle-explorer-pages/mathematics/graph-theory/one-factor-regular-bipartite/","1-因子與正則二分圖的分解"],["/principle-explorer-pages/mathematics/graph-theory/euler-to-two-factorization/","2-因子分解：從 Euler 迴路到匹配"],["/principle-explorer-pages/mathematics/graph-theory/bipartite-edge-coloring/","邊著色：二分圖何時只要最大度數？"]]},{"title":"平面性","href":"/principle-explorer-pages/mathematics/graph-theory/planarity/","articles":[["/principle-explorer-pages/mathematics/graph-theory/planar-drawings-and-edge-bounds/","線畫交叉了，怎麼判斷圖能不能攤平？"],["/principle-explorer-pages/mathematics/graph-theory/kuratowski-subdivisions/","邊數過關了，怎麼拆出非平面的證據？"]]},{"title":"平面圖著色","href":"/principle-explorer-pages/mathematics/graph-theory/planar-coloring/","articles":[["/principle-explorer-pages/mathematics/graph-theory/planar-low-degree/","平面圖為什麼總有一個頂點最多接五條邊？"],["/principle-explorer-pages/mathematics/graph-theory/five-color-theorem/","五種顏色都被鄰點占了，怎麼騰出一色？"]]},{"title":"Ramsey 與極值圖論","href":"/principle-explorer-pages/mathematics/graph-theory/ramsey-and-extremal-graphs/","articles":[["/principle-explorer-pages/mathematics/graph-theory/ramsey-monochromatic-triangles/","Ramsey 數與單色三角形"],["/principle-explorer-pages/mathematics/graph-theory/mantel-triangle-free-graphs/","Mantel 定理：禁止三角形的最大邊數"],["/principle-explorer-pages/mathematics/graph-theory/turan-forbidden-cliques/","Turán 定理：禁止大團時怎麼連最多邊？"]]}]},
{"domain":"數學","id":"modern-cryptography","openingQuestion":"能還原的加密，就一定有保密嗎？","title":"現代密碼學","href":"/principle-explorer-pages/mathematics/modern-cryptography/","units":[{"title":"安全目標與完美保密","href":"/principle-explorer-pages/mathematics/modern-cryptography/security-and-secrecy/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/correctness-and-security-goals/","什麼叫正確，什麼叫保密？"],["/principle-explorer-pages/mathematics/modern-cryptography/one-time-pad-perfect-secrecy/","一次性密碼本為什麼完美保密？"],["/principle-explorer-pages/mathematics/modern-cryptography/perfect-secrecy-key-space-bound/","完美保密的金鑰下界：為什麼金鑰至少要和明文一樣多？"]]},{"title":"計算安全與偽隨機產生器","href":"/principle-explorer-pages/mathematics/modern-cryptography/computational-security/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/computational-indistinguishability/","兩種世界不完全一樣，還能談保密嗎？"],["/principle-explorer-pages/mathematics/modern-cryptography/pseudorandom-generators-and-hybrids/","一段短種子，怎麼接上一次性遮罩的證明？"],["/principle-explorer-pages/mathematics/modern-cryptography/cryptographic-randomness-seed-and-nonce/","密碼亂數來源：熵源、種子、nonce 與長期金鑰"]]},{"title":"PRF、PRP 與對稱加密","href":"/principle-explorer-pages/mathematics/modern-cryptography/symmetric-encryption/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/keyed-functions-and-permutations/","一個金鑰選出函數，還是選出排列？"],["/principle-explorer-pages/mathematics/modern-cryptography/prp-prf-switching-bound/","PRP／PRF 切換界：有限次查詢能分清函數與排列嗎？"],["/principle-explorer-pages/mathematics/modern-cryptography/aes-round-transformations/","AES 輪結構：替代、移位、混合與加輪金鑰"],["/principle-explorer-pages/mathematics/modern-cryptography/repeated-messages-and-nonces/","同一把金鑰用多次，還要滿足什麼條件？"],["/principle-explorer-pages/mathematics/modern-cryptography/symmetric-modes-and-prf-hybrids/","對稱加密模式：PRF 的保密證明、CBC 的 IV 與 CTR 的計數值"]]},{"title":"雜湊、MAC 與 HKDF","href":"/principle-explorer-pages/mathematics/modern-cryptography/hashing-and-key-derivation/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/hashes-and-message-authentication/","摘要和認證標籤，都能用來驗檔案嗎？"],["/principle-explorer-pages/mathematics/modern-cryptography/ideal-hash-birthday-bound/","生日界：為什麼找碰撞只需平方根量級？"],["/principle-explorer-pages/mathematics/modern-cryptography/sha2-sha3-and-shake/","SHA-2、SHA-3 與 SHAKE：摘要長度由誰決定？"],["/principle-explorer-pages/mathematics/modern-cryptography/universal-hashing-collision-bound/","通用雜湊與有限域碰撞界"],["/principle-explorer-pages/mathematics/modern-cryptography/one-time-authentication-difference-bound/","一次認證的差值界：知道一個標籤後還剩哪些金鑰？"],["/principle-explorer-pages/mathematics/modern-cryptography/mac-security-and-hmac/","MAC 不可偽造與 HMAC 的兩層雜湊"],["/principle-explorer-pages/mathematics/modern-cryptography/hkdf-extract-and-expand/","從一份祕密，怎麼取出不同用途的金鑰？"]]},{"title":"認證加密與關聯資料","href":"/principle-explorer-pages/mathematics/modern-cryptography/authenticated-encryption/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/authenticated-encryption-and-cca/","認證加密：從 IND-CPA 推到 IND-CCA"],["/principle-explorer-pages/mathematics/modern-cryptography/encrypt-then-mac/","Encrypt-then-MAC：為什麼先驗密文？"],["/principle-explorer-pages/mathematics/modern-cryptography/authenticated-encryption-and-aad/","保密和驗完整性，怎麼放進同一個介面？"],["/principle-explorer-pages/mathematics/modern-cryptography/aead-verify-before-release/","驗證之後，只能交出明文或明確失敗"]]},{"title":"數論、公鑰與金鑰建立","href":"/principle-explorer-pages/mathematics/modern-cryptography/public-key-and-key-establishment/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/diffie-hellman-correctness/","為什麼雙方會算出同一個共享值？"],["/principle-explorer-pages/mathematics/modern-cryptography/diffie-hellman-three-problems/","Diffie–Hellman 三個難題：解指數、算共享值與辨認共享值"],["/principle-explorer-pages/mathematics/modern-cryptography/public-key-encryption-agreement-and-kem/","公鑰加密、金鑰協議和金鑰封裝，各交付什麼？"],["/principle-explorer-pages/mathematics/modern-cryptography/elgamal-encryption-correctness/","ElGamal 公鑰加密的正確性：用同一個共享值解開遮罩"],["/principle-explorer-pages/mathematics/modern-cryptography/public-key-indistinguishability-and-elgamal/","公鑰加密的語意安全：挑戰密文能分出哪個訊息嗎？"],["/principle-explorer-pages/mathematics/modern-cryptography/rsa-trapdoor-permutation-correctness/","RSA 陷門排列的正確性：非互質的輸入也能還原嗎？"],["/principle-explorer-pages/mathematics/modern-cryptography/chosen-ciphertext-security-and-oaep/","選擇密文安全（IND-CCA）與 RSA-OAEP"],["/principle-explorer-pages/mathematics/modern-cryptography/elliptic-curve-point-addition/","橢圓曲線點加法：斜率與座標都在有限域內算"],["/principle-explorer-pages/mathematics/modern-cryptography/elliptic-curve-diffie-hellman-shared-point/","橢圓曲線 Diffie–Hellman：為什麼兩邊得到同一個點？"]]},{"title":"數位簽章與公鑰信任","href":"/principle-explorer-pages/mathematics/modern-cryptography/signatures-and-trust/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/signatures-and-public-verification/","誰可以簽，誰可以驗？"],["/principle-explorer-pages/mathematics/modern-cryptography/schnorr-signature-verification-equation/","Schnorr 簽章的驗證等式：如何只用公鑰檢查回應"],["/principle-explorer-pages/mathematics/modern-cryptography/hash-and-sign-unforgeability/","Hash-and-sign：先雜湊再簽，兩層各要保證什麼？"],["/principle-explorer-pages/mathematics/modern-cryptography/signature-algorithm-families/","數位簽章演算法分類：RSA-PSS、DSA、ECDSA 與 EdDSA"],["/principle-explorer-pages/mathematics/modern-cryptography/public-key-identity-and-certificates/","驗過簽章，怎麼知道公鑰屬於誰？"],["/principle-explorer-pages/mathematics/modern-cryptography/certificate-revocation-evidence/","憑證撤銷：還在效期內，也要查狀態"]]},{"title":"TLS 1.3 與金鑰生命週期","href":"/principle-explorer-pages/mathematics/modern-cryptography/tls-handshake-and-keys/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/tls-handshake-and-authentication/","TLS 握手時，瀏覽器在確認什麼？"],["/principle-explorer-pages/mathematics/modern-cryptography/tls-record-layer-and-key-schedule/","TLS 1.3 記錄層與金鑰調度：逐字稿、金鑰與記錄各做什麼"],["/principle-explorer-pages/mathematics/modern-cryptography/tls-key-lifecycle-and-early-data/","為什麼 TLS 的每個方向和階段分開用金鑰？"],["/principle-explorer-pages/mathematics/modern-cryptography/tls-key-material-lifetimes/","TLS 金鑰生命週期：簽章私鑰、臨時私值與流量金鑰"],["/principle-explorer-pages/mathematics/modern-cryptography/tls-version-exchange-and-signature/","TLS 版本、金鑰交換與簽章：從握手分開讀三件事"]]},{"title":"後量子標準導讀","href":"/principle-explorer-pages/mathematics/modern-cryptography/post-quantum-standards/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/quantum-threat-and-cryptographic-assumptions/","量子威脅模型：分解、離散對數與對稱搜尋"],["/principle-explorer-pages/mathematics/modern-cryptography/post-quantum-functions/","後量子遷移，換掉的是哪一項功能？"],["/principle-explorer-pages/mathematics/modern-cryptography/pq-parameter-sets-and-lwe/","後量子參數集與 LWE：讀懂 ML-KEM、ML-DSA、SLH-DSA 的名稱"],["/principle-explorer-pages/mathematics/modern-cryptography/post-quantum-hybrid-tls/","原語已標準化，連線就採用它了嗎？"]]},{"title":"綜合驗收","href":"/principle-explorer-pages/mathematics/modern-cryptography/capstone/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/tls-evidence-and-assumptions/","從握手紀錄，畫出誰相信誰"],["/principle-explorer-pages/mathematics/modern-cryptography/cryptography-capstone-evidence/","一次公開測試，驗到了哪一層？"]]},{"title":"單向函數與歸約","href":"/principle-explorer-pages/mathematics/modern-cryptography/one-way-functions/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/one-way-functions-and-reductions/","一個方向容易算，什麼時候叫單向？"]],"optional":true},{"title":"格與 LWE 的數學","href":"/principle-explorer-pages/mathematics/modern-cryptography/lattices-and-lwe/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/lattices-and-lwe-notation/","一組小誤差方程，和精確方程差在哪裡？"]],"optional":true},{"title":"零知識與簡潔論證","href":"/principle-explorer-pages/mathematics/modern-cryptography/zero-knowledge/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/zero-knowledge-and-succinctness/","證明可以不公開見證嗎？"]],"optional":true},{"title":"同態加密與多方計算","href":"/principle-explorer-pages/mathematics/modern-cryptography/private-computation/","articles":[["/principle-explorer-pages/mathematics/modern-cryptography/homomorphic-computation-and-mpc/","哪些資料不公開，也能算出總和？"]],"optional":true},{"title":"門檻秘密分享","href":"/principle-explorer-pages/mathematics/modern-cryptography/threshold-secret-sharing/","optional":true,"articles":[["/principle-explorer-pages/mathematics/modern-cryptography/shamir-secret-sharing-interpolation/","Shamir 秘密分享與有限域插值"],["/principle-explorer-pages/mathematics/modern-cryptography/shamir-privacy-below-threshold/","Shamir 秘密分享的保密性：少於門檻的份額不能縮小秘密範圍"]]}]},
{domain:'數學',id:'number-theory',openingQuestion:'兩條不同長度的紙帶，怎麼剪出同樣長、又剛好用完的小段？',title:'數論',href:'/principle-explorer-pages/mathematics/number-theory/',units:[{title:'整除與最大公因數',href:'/principle-explorer-pages/mathematics/units/divisibility/',articles:[['/principle-explorer-pages/mathematics/number-theory/gcd/','最大公因數與輾轉相除法'],['/principle-explorer-pages/mathematics/number-theory/bezout/','貝祖等式與輾轉相除法的回代'],['/principle-explorer-pages/mathematics/number-theory/congruence/','同餘關係與模運算'],['/principle-explorer-pages/mathematics/number-theory/inverse/','模逆元與同餘消去律'],['/principle-explorer-pages/mathematics/number-theory/linear/','線性同餘方程的解'],["/principle-explorer-pages/mathematics/number-theory/fundamental-theorem-of-arithmetic/", "算術基本定理與唯一分解"]],extensions:[['/principle-explorer-pages/mathematics/number-theory/powers/','模冪與重複平方法'],['/principle-explorer-pages/mathematics/number-theory/fermat/','費馬小定理'],['/principle-explorer-pages/mathematics/number-theory/order/','模乘法階與冪的週期'],['/principle-explorer-pages/mathematics/number-theory/finite-groups-and-element-order/','有限群與元素的階：為什麼元素的階整除群大小？'],['/principle-explorer-pages/mathematics/number-theory/totient/','歐拉函數與歐拉定理'],['/principle-explorer-pages/mathematics/number-theory/mobius-inversion/','莫比烏斯反演：從因數加總找回原值'],['/principle-explorer-pages/mathematics/number-theory/dirichlet-convolution/','狄利克雷卷積：把因數加總還原'],["/principle-explorer-pages/mathematics/number-theory/divisor-reciprocal-sum/","因數倒數和與質因數乘積"],["/principle-explorer-pages/mathematics/number-theory/pythagorean-triples/","畢氏三元組與平方數面積"],["/principle-explorer-pages/mathematics/number-theory/rational-points-on-conics/","單位圓上的有理點與畢氏三元組"],["/principle-explorer-pages/mathematics/number-theory/mordell-equations/","Mordell 方程的整數點與無解證明"],["/principle-explorer-pages/mathematics/number-theory/pell-equation/","佩爾方程：從最小正解生成所有正解"],['/principle-explorer-pages/mathematics/number-theory/zeta-euler-product/','從正整數的級數到質數的乘積'],['/principle-explorer-pages/mathematics/number-theory/phi-dirichlet-series/','歐拉 φ 函數的狄利克雷級數'],['/principle-explorer-pages/mathematics/number-theory/visible-lattice-points/','互質格點的比例：為什麼趨近於 1／ζ(2)？'],['/principle-explorer-pages/mathematics/number-theory/squarefree-dirichlet-series/','無平方因子的整數：怎麼從 ζ 比值讀出來？'],['/principle-explorer-pages/mathematics/number-theory/prime-harmonic-series/','質數的倒數加起來，為什麼沒有上界？'],['/principle-explorer-pages/mathematics/number-theory/prime-counting-approximations/','質數計數函數、對數積分與誤差'],['/principle-explorer-pages/mathematics/number-theory/totient-average/','歐拉函數的平均值為什麼近似 3N／π²？'],['/principle-explorer-pages/mathematics/number-theory/dirichlet-eta/','狄利克雷 η 函數：交錯級數為什麼能在 s=1 收斂？'],["/principle-explorer-pages/mathematics/number-theory/zeta-analytic-continuation/","ζ 函數的複數延拓"],["/principle-explorer-pages/mathematics/number-theory/zeta-functional-equation/","ζ 的函數方程與零點"],["/principle-explorer-pages/mathematics/number-theory/chebyshev-explicit-formula/","切比雪夫加權和的顯式公式"],["/principle-explorer-pages/mathematics/number-theory/riemann-explicit-formula/","黎曼顯式公式"]]},{title:'同時滿足幾個餘數條件',href:'/principle-explorer-pages/mathematics/units/simultaneous/',articles:[['/principle-explorer-pages/mathematics/number-theory/crt/','中國剩餘定理與聯立同餘'],['/principle-explorer-pages/mathematics/number-theory/crt-fold/','多個同餘條件的逐步合併'],['/principle-explorer-pages/mathematics/number-theory/crt-weights/','中國剩餘定理的權重構造']],extensions:[['/principle-explorer-pages/mathematics/number-theory/crt-readback/','非互質模數的相容條件與錯誤偵測']]},{"title":"原根與模平方","href":"/principle-explorer-pages/mathematics/units/primitive-roots-and-squares/","articles":[["/principle-explorer-pages/mathematics/number-theory/primitive-roots/","原根：一個底數能生成所有可逆餘數嗎？"],["/principle-explorer-pages/mathematics/number-theory/primitive-root-existence/","質數模為什麼一定有原根？"],["/principle-explorer-pages/mathematics/number-theory/quadratic-residues/","二次剩餘與歐拉判準"],["/principle-explorer-pages/mathematics/number-theory/legendre-symbol/","勒讓德符號與乘法性"],["/principle-explorer-pages/mathematics/number-theory/quadratic-supplements/","−1 與 2 的補充律"]],"extensions":[["/principle-explorer-pages/mathematics/number-theory/sums-of-two-squares/","兩平方和定理：哪些正整數是兩個平方的和？"]]},{"title":"二次互反律","href":"/principle-explorer-pages/mathematics/units/quadratic-reciprocity/","articles":[["/principle-explorer-pages/mathematics/number-theory/eisenstein-parity/","艾森斯坦的奇偶判準"],["/principle-explorer-pages/mathematics/number-theory/quadratic-reciprocity/","二次互反律"]]},{"title":"合數模的平方同餘","href":"/principle-explorer-pages/mathematics/units/composite-square-roots/","articles":[["/principle-explorer-pages/mathematics/number-theory/square-roots-of-one/","合數模下，平方等於 1 有幾個解？"],["/principle-explorer-pages/mathematics/number-theory/square-root-lifting/","從質數模的平方根逐層升階"],["/principle-explorer-pages/mathematics/number-theory/odd-composite-square-roots/","奇合數模的平方同餘：局部升階再合併"]]},{"title":"平方同餘的例外與配方","href":"/principle-explorer-pages/mathematics/units/quadratic-congruence-extensions/","articles":[["/principle-explorer-pages/mathematics/number-theory/odd-square-roots-mod-power-of-two/","模 2 的冪，奇數右端何時有平方根？"],["/principle-explorer-pages/mathematics/number-theory/nonunit-square-roots/","右端含有質因數時，先退階"],["/principle-explorer-pages/mathematics/number-theory/quadratic-completing-square/","用配方法解一般二次同餘"]]}]},
{"domain":"數學","id":"linear-algebra","openingQuestion":"兩個固定的向量，什麼時候能組成整個平面？","title":"線性代數","href":"/principle-explorer-pages/mathematics/linear-algebra/","units":[{"title":"從線性組合到解方程組","href":"/principle-explorer-pages/mathematics/units/vectors-and-systems/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/linear-combinations/","向量與線性組合"],["/principle-explorer-pages/mathematics/linear-algebra/row-and-column-views/","同一組線性方程的兩種讀法：橫列與直欄"],["/principle-explorer-pages/mathematics/linear-algebra/elimination-and-back-substitution/","非零主元、消去與回代"],["/principle-explorer-pages/mathematics/linear-algebra/zero-pivot-and-solutions/","主元位置是零時怎麼處理？"]]},{"title":"向量長度、內積與正交","href":"/principle-explorer-pages/mathematics/units/lengths-and-orthogonality/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/vector-length-and-dot-product/","向量長度與內積"],["/principle-explorer-pages/mathematics/linear-algebra/angle-and-orthogonality/","內積、夾角與正交"]]},{"title":"矩陣乘法與消去","href":"/principle-explorer-pages/mathematics/units/matrix-operations-and-elimination/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/matrix-multiplication/","矩陣乘法：尺寸與先後作用"],["/principle-explorer-pages/mathematics/linear-algebra/elimination-matrices/","消去矩陣：用左乘做橫列操作"]]},{"title":"反矩陣與求逆","href":"/principle-explorer-pages/mathematics/units/inverse-matrices-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/inverse-matrix-criteria/","反矩陣與可逆判準"],["/principle-explorer-pages/mathematics/linear-algebra/gauss-jordan-inverse/","Gauss–Jordan：從增廣矩陣求反矩陣"]]},{"title":"LU 分解與換列","href":"/principle-explorer-pages/mathematics/units/lu-factorization-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/lu-factorization/","不用換列的 LU 分解"],["/principle-explorer-pages/mathematics/linear-algebra/pivoted-lu/","換列矩陣與 PA=LU"]]},{"title":"子空間、直欄空間與零空間","href":"/principle-explorer-pages/mathematics/units/column-and-null-spaces/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/vector-subspaces-and-column-space/","向量空間、子空間與直欄空間"],["/principle-explorer-pages/mathematics/linear-algebra/nullspace-and-homogeneous-solutions/","零空間與齊次方程的全解"]]},{"title":"非齊次方程的全解","href":"/principle-explorer-pages/mathematics/units/complete-linear-solutions-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/complete-linear-system-solution/","非齊次方程的全解：何時有解，怎麼找齊"]]},{"title":"線性獨立、基底與維度","href":"/principle-explorer-pages/mathematics/units/independence-basis-dimension-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/linear-independence-and-span/","線性獨立與張成"],["/principle-explorer-pages/mathematics/linear-algebra/basis-coordinates-and-dimension/","基底、座標與維度"]]},{"title":"四個基本子空間與秩－零度","href":"/principle-explorer-pages/mathematics/units/four-subspaces-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/four-fundamental-subspaces/","四個基本子空間與秩－零度"]]},{"title":"正交子空間與正交補","href":"/principle-explorer-pages/mathematics/units/orthogonal-complement-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/orthogonal-complements/","正交子空間與正交補"]]},{"title":"正交投影與常態方程","href":"/principle-explorer-pages/mathematics/units/orthogonal-projection-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/projection-onto-line/","正交投影到一條直線"],["/principle-explorer-pages/mathematics/linear-algebra/subspace-projection-normal-equations/","投影到子空間：常態方程與投影矩陣"]]},{"title":"最小平方法","href":"/principle-explorer-pages/mathematics/units/least-squares-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/least-squares-line-fit/","最小平方法：從資料點到最佳直線"]]},{"title":"正交單位基底與 QR 分解","href":"/principle-explorer-pages/mathematics/units/orthonormal-bases-and-qr-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/orthonormal-basis-coordinates/","正交單位基底與座標"],["/principle-explorer-pages/mathematics/linear-algebra/gram-schmidt-thin-qr/","Gram–Schmidt 與薄 QR 分解"]]},{"title":"行列式：定義與算法","href":"/principle-explorer-pages/mathematics/units/determinants-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/determinant-row-operations/","行列式的三條規則與消去"],["/principle-explorer-pages/mathematics/linear-algebra/determinant-permutations-cofactors/","行列式的排列公式與餘因子"]]},{"title":"行列式的應用","href":"/principle-explorer-pages/mathematics/units/determinant-applications-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/determinant-product-cramers-rule/","行列式乘積與克拉默法則"],["/principle-explorer-pages/mathematics/linear-algebra/signed-area-and-volume/","行列式與有向面積、體積"]]},{"title":"特徵值與特徵空間","href":"/principle-explorer-pages/mathematics/units/eigenvalues-eigenspaces-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/eigenvalues-eigenspaces-characteristic-polynomial/","特徵值、特徵空間與特徵多項式"]]},{"title":"特徵向量基底與對角化","href":"/principle-explorer-pages/mathematics/units/diagonalization-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/eigenvector-basis-diagonalization/","特徵向量基底與對角化"]]},{"title":"實對稱矩陣與譜定理","href":"/principle-explorer-pages/mathematics/units/real-symmetric-spectral-theorem-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/real-symmetric-spectral-theorem/","實對稱矩陣與譜定理"]]},{"title":"正定性與格拉姆矩陣","href":"/principle-explorer-pages/mathematics/units/positive-definiteness-and-gram-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/positive-semidefinite-gram-matrices/","正定、半正定與格拉姆矩陣"]]},{"title":"奇異值分解（SVD）","href":"/principle-explorer-pages/mathematics/units/singular-value-decomposition-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/singular-values-reduced-svd/","奇異值與精簡 SVD"],["/principle-explorer-pages/mathematics/linear-algebra/full-svd-nullspaces-rank-one/","完整 SVD、零空間與秩一展開"]]},{"title":"線性映射與換基底","href":"/principle-explorer-pages/mathematics/units/linear-maps-and-bases-unit/","articles":[["/principle-explorer-pages/mathematics/linear-algebra/linear-maps-kernel-image/","線性映射、核與像"],["/principle-explorer-pages/mathematics/linear-algebra/matrix-representations-change-of-basis/","線性映射的矩陣、換基與相似"]]},{"title":"矩陣冪與線性動態","href":"/principle-explorer-pages/mathematics/units/matrix-dynamics-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/linear-algebra/matrix-powers-and-difference-equations/","矩陣冪與線性差分方程"],["/principle-explorer-pages/mathematics/linear-algebra/matrix-exponential-and-linear-odes/","矩陣指數與常係數線性微分方程"],["/principle-explorer-pages/mathematics/linear-algebra/jordan-chains-and-blocks/","廣義特徵向量、Jordan 鏈與 Jordan 形"]]},{"title":"SVD 幾何、低秩近似與偽逆","href":"/principle-explorer-pages/mathematics/units/svd-applications-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/linear-algebra/svd-geometry-and-low-rank/","SVD 的幾何與最佳低秩近似"],["/principle-explorer-pages/mathematics/linear-algebra/pseudoinverse-and-minimum-norm/","偽逆與最短的最小平方解"],["/principle-explorer-pages/mathematics/linear-algebra/regularized-least-squares/","怎麼在擬合與解的大小之間取捨？"],["/principle-explorer-pages/mathematics/linear-algebra/regularization-singular-directions/","正則化如何縮小奇異方向？"]]},{"title":"最小平方建模與求解","href":"/principle-explorer-pages/mathematics/units/least-squares-modeling-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/linear-algebra/multiobjective-least-squares/","多目標最小平方與權重取捨"],["/principle-explorer-pages/mathematics/linear-algebra/equality-constrained-least-squares/","等式約束最小平方與 KKT 方程"],["/principle-explorer-pages/mathematics/linear-algebra/gauss-newton-and-linearization/","Gauss–Newton 法與非線性最小平方"]]},{"title":"多步量測與狀態估計","href":"/principle-explorer-pages/mathematics/units/state-estimation-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/linear-algebra/finite-horizon-observability/","有限時間可觀測性：從讀數辨認初始狀態"],["/principle-explorer-pages/mathematics/linear-algebra/trajectory-estimation/","軌跡估計：量測誤差與速度變化的取捨"]]},{"title":"複數矩陣與傅立葉分析","href":"/principle-explorer-pages/mathematics/units/complex-matrices-and-fourier-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/linear-algebra/complex-numbers-and-inner-products/","複數、單位根與複數內積"],["/principle-explorer-pages/mathematics/linear-algebra/hermitian-unitary-and-normal/","厄米矩陣、酉矩陣與正規矩陣"],["/principle-explorer-pages/mathematics/linear-algebra/discrete-fourier-transform-and-fft/","離散傅立葉變換與 FFT"],["/principle-explorer-pages/mathematics/linear-algebra/fourier-series-and-projection/","傅立葉級數與函數的正交投影"]]},{"title":"矩陣模型與線性規劃","href":"/principle-explorer-pages/mathematics/units/linear-algebra-models-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/linear-algebra/incidence-matrices-and-graph-laplacian/","關聯矩陣、迴路與圖拉普拉斯矩陣"],["/principle-explorer-pages/mathematics/linear-algebra/spectral-embedding-fiedler/","讓相鄰節點在新座標上靠近"],["/principle-explorer-pages/mathematics/linear-algebra/spectral-ordering-and-bisection/","用譜座標排序、切圖與畫圖"],["/principle-explorer-pages/mathematics/linear-algebra/engineering-equilibrium-and-stiffness/","工程平衡與勁度矩陣"],["/principle-explorer-pages/mathematics/linear-algebra/markov-matrices-and-steady-states/","馬可夫矩陣與穩態分布"],["/principle-explorer-pages/mathematics/linear-algebra/linear-programming-and-duality/","線性規劃、單形法與對偶"],["/principle-explorer-pages/mathematics/linear-algebra/graphics-and-homogeneous-coordinates/","齊次座標與電腦圖學的仿射變換"],["/principle-explorer-pages/mathematics/linear-algebra/matrix-ciphers-over-finite-rings/","有限體與模矩陣的可逆性"]]},{"title":"矩陣範數與直接求解","href":"/principle-explorer-pages/mathematics/units/numerical-direct-methods-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/linear-algebra/matrix-norms-and-conditioning/","矩陣範數、條件數與解的敏感度"],["/principle-explorer-pages/mathematics/linear-algebra/numerical-elimination-and-pivoting/","浮點消去、部分選主元與稀疏填入"],["/principle-explorer-pages/mathematics/linear-algebra/cholesky-and-positive-pivots/","正主元、Sylvester 判準與 Cholesky 分解"],["/principle-explorer-pages/mathematics/linear-algebra/householder-and-givens-qr/","Householder 反射、Givens 旋轉與 QR"]]},{"title":"迭代求解與數值特徵值","href":"/principle-explorer-pages/mathematics/units/numerical-iterations-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/linear-algebra/stationary-iterations-for-linear-systems/","固定迭代法：Jacobi、Gauss–Seidel 與 SOR"],["/principle-explorer-pages/mathematics/linear-algebra/conjugate-gradient-and-preconditioners/","共軛梯度法與預條件"],["/principle-explorer-pages/mathematics/linear-algebra/numerical-eigenvalue-methods/","冪法、反冪法與 QR 特徵值迭代"]]},{"title":"共變異矩陣與資料降維","href":"/principle-explorer-pages/mathematics/units/covariance-and-data-geometry-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/linear-algebra/covariance-matrices-and-linear-maps/","共變異矩陣與線性變換"],["/principle-explorer-pages/mathematics/linear-algebra/pca-from-covariance-and-svd/","主成分分析：由共變異矩陣到 SVD"],["/principle-explorer-pages/mathematics/linear-algebra/multivariate-gaussian-and-weighted-least-squares/","多變量常態與加權最小平方法"],["/principle-explorer-pages/mathematics/linear-algebra/conditional-gaussians/","觀測到一個分量後，高斯分布怎麼變？"],["/principle-explorer-pages/mathematics/linear-algebra/mmse-conditional-expectation/","為什麼條件期望讓均方誤差最小？"],["/principle-explorer-pages/mathematics/linear-algebra/gaussian-linear-measurements/","加上先驗的線性量測"]]}]},
{"domain":"數學","id":"statistics","openingQuestion":"同一個母體，為什麼兩次抽樣會得到不同比例？","title":"統計","href":"/principle-explorer-pages/mathematics/statistics/","units":[{"title":"統計模型與抽樣","href":"/principle-explorer-pages/mathematics/units/statistical-models-and-sampling/","articles":[["/principle-explorer-pages/mathematics/statistics/observation-and-statistical-models/","從觀測到統計模型：固定但未知的 p"],["/principle-explorer-pages/mathematics/statistics/sampling-distribution-of-a-proportion/","樣本比例的抽樣分布與變動"]]},{"title":"連續分布與常態","href":"/principle-explorer-pages/mathematics/units/continuous-distributions-and-normal/","articles":[["/principle-explorer-pages/mathematics/statistics/density-and-cumulative-distribution/","從密度到累積分布"],["/principle-explorer-pages/mathematics/statistics/standard-normal-and-quantiles/","標準常態、標準化與分位數"]]},{"title":"大數法則與中央極限定理","href":"/principle-explorer-pages/mathematics/units/law-of-large-numbers-and-clt/","articles":[["/principle-explorer-pages/mathematics/statistics/weak-law-of-large-numbers/","弱大數法則：樣本平均何時靠近母體平均？"],["/principle-explorer-pages/mathematics/statistics/central-limit-theorem/","中央極限定理：標準化後的樣本平均趨近常態"]]},{"title":"估計量的誤差與相合性","href":"/principle-explorer-pages/mathematics/units/bias-variance-and-consistency/","articles":[["/principle-explorer-pages/mathematics/statistics/bias-variance-and-mse/","估計量怎麼比較：偏差、變異與均方誤差"],["/principle-explorer-pages/mathematics/statistics/estimator-consistency/","相合性：資料愈多，估計量會靠近真值嗎？"]]},{"title":"概似與最大概似","href":"/principle-explorer-pages/mathematics/units/likelihood-and-maximum-likelihood/","articles":[["/principle-explorer-pages/mathematics/statistics/discrete-likelihood-and-mle/","離散概似與最大概似：固定資料，找最支持它的參數"],["/principle-explorer-pages/mathematics/statistics/continuous-likelihood-and-support/","連續概似：密度與會移動的支持範圍"]]},{"title":"動差法","href":"/principle-explorer-pages/mathematics/units/method-of-moments/","articles":[["/principle-explorer-pages/mathematics/statistics/method-of-moments/","動差法：把樣本動差配回模型"]]},{"title":"信賴區間","href":"/principle-explorer-pages/mathematics/units/confidence-intervals/","articles":[["/principle-explorer-pages/mathematics/statistics/confidence-interval-coverage/","信賴區間：95% 是誰的機率？"],["/principle-explorer-pages/mathematics/statistics/proportion-asymptotic-confidence-interval/","樣本比例的漸近信賴區間"]]},{"title":"假設檢定","href":"/principle-explorer-pages/mathematics/units/hypothesis-testing/","articles":[["/principle-explorer-pages/mathematics/statistics/hypotheses-errors-and-power/","假設檢定：先決定怎麼判，再看資料"],["/principle-explorer-pages/mathematics/statistics/two-sided-z-test-and-p-value/","雙尾平均數檢定與 p 值：z、單樣本 t 與配對 t"],["/principle-explorer-pages/mathematics/statistics/independent-two-sample-pooled-t/","獨立兩樣本 t 檢定：等變異的平均差"],["/principle-explorer-pages/mathematics/statistics/one-way-anova-f-test/","單因子變異數分析：比較多組平均數"]]},{"title":"卡方檢定","href":"/principle-explorer-pages/mathematics/units/chi-square-goodness-of-fit/","articles":[["/principle-explorer-pages/mathematics/statistics/pearson-goodness-of-fit/","卡方適合度檢定：一整組比例像不像指定分布？"],["/principle-explorer-pages/mathematics/statistics/pearson-contingency-independence/","列聯表的卡方獨立性檢定"]]},{"title":"簡單線性迴歸","href":"/principle-explorer-pages/mathematics/units/simple-linear-regression/","articles":[["/principle-explorer-pages/mathematics/statistics/simple-regression-model-and-residuals/","簡單線性迴歸：資料、平均線與殘差"],["/principle-explorer-pages/mathematics/statistics/regression-slope-inference/","斜率的標準誤、信賴區間與檢定"]]},{"title":"多元線性迴歸","href":"/principle-explorer-pages/mathematics/units/multiple-linear-regression/","articles":[["/principle-explorer-pages/mathematics/statistics/multiple-regression-conditional-slopes/","多元線性迴歸：固定其他變數後，斜率在說什麼？"]]},{"title":"貝氏統計","href":"/principle-explorer-pages/mathematics/units/bayesian-statistics/","articles":[["/principle-explorer-pages/mathematics/statistics/bayesian-prior-likelihood-and-posterior/","貝氏統計：從先驗和概似得到後驗"],["/principle-explorer-pages/mathematics/statistics/bayesian-posterior-summary/","後驗平均與可信區間"]]},{"title":"資料探索與研究設計","href":"/principle-explorer-pages/mathematics/units/statistical-exploration-and-design-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/statistics/descriptive-distributions-and-robust-summaries/","用圖與抗極端值的摘要讀分布"],["/principle-explorer-pages/mathematics/statistics/correlation-and-quantile-plots/","散點圖、相關係數與 Q–Q 圖"],["/principle-explorer-pages/mathematics/statistics/sampling-and-randomized-study-designs/","機率抽樣、隨機分派與區集設計"]]},{"title":"不等變異、比例與多重推論","href":"/principle-explorer-pages/mathematics/units/robust-statistical-inference-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/statistics/welch-inference-for-unequal-variances/","不等變異數下的 Welch 平均差推論"],["/principle-explorer-pages/mathematics/statistics/proportion-score-intervals-and-testing/","單比例的 Wilson 區間與兩比例相等性檢定"],["/principle-explorer-pages/mathematics/statistics/contrasts-and-multiple-comparisons/","平均數對比與多重比較"],["/principle-explorer-pages/mathematics/statistics/power-effect-size-and-precision/","檢定力、效應量與樣本數"]]},{"title":"因子模型與迴歸診斷","href":"/principle-explorer-pages/mathematics/units/regression-and-anova-model-checks-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/statistics/factorial-and-repeated-measures-anova/","因子交互作用與重複量測的變異數分析"],["/principle-explorer-pages/mathematics/statistics/regression-diagnostics-and-transformations/","迴歸診斷、影響點與資料轉換"]]},{"title":"精確檢定與秩方法","href":"/principle-explorer-pages/mathematics/units/exact-and-rank-inference-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/statistics/sparse-chi-square-and-fisher-exact/","稀疏列聯表與 Fisher 精確檢定"],["/principle-explorer-pages/mathematics/statistics/permutation-and-rank-tests/","置換檢定與秩檢定"]]}]},
{"domain":"數學","id":"information-theory","openingQuestion":"為什麼越不容易預料的結果，反而帶來更多資訊？","title":"資訊理論","href":"/principle-explorer-pages/mathematics/information-theory/","units":[{"title":"自資訊與熵","href":"/principle-explorer-pages/mathematics/units/self-information-and-entropy/","articles":[["/principle-explorer-pages/mathematics/information-theory/self-information-and-entropy/","自資訊與熵：為什麼越少見，單次資訊量越大？"]]},{"title":"聯合熵與條件熵","href":"/principle-explorer-pages/mathematics/units/joint-and-conditional-entropy/","articles":[["/principle-explorer-pages/mathematics/information-theory/joint-and-conditional-entropy/","聯合熵與條件熵：知道另一個結果後，還剩多少不確定性？"]]},{"title":"互資訊與相對熵","href":"/principle-explorer-pages/mathematics/units/mutual-information-and-kl-divergence/","articles":[["/principle-explorer-pages/mathematics/information-theory/mutual-information/","互資訊：知道另一個結果後，平均少了多少不確定性？"],["/principle-explorer-pages/mathematics/information-theory/relative-entropy/","相對熵：同一批結果，用錯分布會差多少？"]]},{"title":"無失真壓縮","href":"/principle-explorer-pages/mathematics/units/lossless-source-coding/","articles":[["/principle-explorer-pages/mathematics/information-theory/prefix-codes-and-kraft/","前綴碼與 Kraft 不等式"],["/principle-explorer-pages/mathematics/information-theory/average-code-length-and-entropy/","平均碼長與熵下界"]]},{"title":"離散通道與容量","href":"/principle-explorer-pages/mathematics/units/discrete-channels-and-capacity/","articles":[["/principle-explorer-pages/mathematics/information-theory/discrete-memoryless-channels/","離散無記憶通道：一張表同時描述收到什麼和怎麼出錯"],["/principle-explorer-pages/mathematics/information-theory/binary-symmetric-channel-capacity/","通道容量：為什麼要換輸入分布來找最大值？"]]},{"title":"通道編碼定理","href":"/principle-explorer-pages/mathematics/units/channel-coding-theorem/","articles":[["/principle-explorer-pages/mathematics/information-theory/channel-coding-theorem/","通道編碼定理：低於容量，為什麼不是零錯誤？"]]},{"title":"資料處理與無失真壓縮","href":"/principle-explorer-pages/mathematics/units/advanced-lossless-information-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/information-theory/data-processing-and-divergence/","資料處理不等式與總變差"],["/principle-explorer-pages/mathematics/information-theory/aep-and-fixed-length-compression/","漸近均分性與固定長度壓縮"],["/principle-explorer-pages/mathematics/information-theory/huffman-and-block-coding/","Huffman 編碼與區塊碼長"],["/principle-explorer-pages/mathematics/information-theory/arithmetic-and-lempel-ziv-coding/","算術編碼與 Lempel–Ziv 字典編碼"]]},{"title":"可靠傳輸與通道極化","href":"/principle-explorer-pages/mathematics/units/reliable-discrete-channel-coding-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/information-theory/random-coding-achievability/","隨機碼本與通道編碼的可達性"],["/principle-explorer-pages/mathematics/information-theory/erasure-channel-and-polarization/","二元抹除通道與極化"]]},{"title":"微分熵與高斯通道","href":"/principle-explorer-pages/mathematics/units/continuous-entropy-and-gaussian-channels-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/information-theory/differential-entropy-and-continuous-aep/","微分熵、量化與連續典型集"],["/principle-explorer-pages/mathematics/information-theory/gaussian-channel-capacity/","實值高斯通道的容量"],["/principle-explorer-pages/mathematics/information-theory/parallel-gaussian-water-filling/","平行高斯通道與注水法"]]},{"title":"率失真與來源通道分離","href":"/principle-explorer-pages/mathematics/units/rate-distortion-and-source-channel-separation-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/information-theory/rate-distortion-theorem/","率失真定理與有失真壓縮"],["/principle-explorer-pages/mathematics/information-theory/binary-gaussian-rate-distortion/","二元來源與高斯來源的率失真函數"],["/principle-explorer-pages/mathematics/information-theory/source-channel-separation-and-shannon-limit/","來源通道分離與 Shannon 失真極限"]]}]},
{"domain":"數學","id":"coding-theory","openingQuestion":"兩個碼字要離多遠，才不會因為幾位錯誤而認錯？","title":"編碼理論","href":"/principle-explorer-pages/mathematics/coding-theory/","units":[{"title":"Hamming 距離與偵錯更正","href":"/principle-explorer-pages/mathematics/units/hamming-distance-and-error-control/","articles":[["/principle-explorer-pages/mathematics/coding-theory/hamming-distance-and-nearest-neighbor/","Hamming 距離與最近鄰"],["/principle-explorer-pages/mathematics/coding-theory/minimum-distance-and-error-guarantees/","最小距離：能保證偵測幾位、更正幾位？"]]},{"title":"二元線性碼與生成矩陣","href":"/principle-explorer-pages/mathematics/units/binary-linear-codes/","articles":[["/principle-explorer-pages/mathematics/coding-theory/binary-linear-codes-and-generator-matrix/","二元線性碼與生成矩陣：用 XOR 產生碼字"]]},{"title":"同位檢查與症候解碼","href":"/principle-explorer-pages/mathematics/units/parity-checks-and-syndromes/","articles":[["/principle-explorer-pages/mathematics/coding-theory/parity-check-matrices/","同位檢查矩陣：為什麼檢查全過就是碼字？"],["/principle-explorer-pages/mathematics/coding-theory/single-error-syndrome-decoding/","症候：用檢查結果找出哪一位出錯"]]},{"title":"Hamming 碼與距離界","href":"/principle-explorer-pages/mathematics/units/hamming-codes-and-bounds/","articles":[["/principle-explorer-pages/mathematics/coding-theory/binary-hamming-codes/","Hamming 碼：把每種單錯配給不重複的症候"],["/principle-explorer-pages/mathematics/coding-theory/sphere-packing-and-singleton-bounds/","球形填充界：碼字為什麼不能排得太密？"]]},{"title":"有限體與多項式插值","href":"/principle-explorer-pages/mathematics/units/finite-fields-and-interpolation/","articles":[["/principle-explorer-pages/mathematics/coding-theory/finite-fields-and-polynomial-interpolation/","有限體與多項式：有限個值為什麼能定出係數？"]]},{"title":"Reed–Solomon 碼","href":"/principle-explorer-pages/mathematics/units/reed-solomon-codes/","articles":[["/principle-explorer-pages/mathematics/coding-theory/reed-solomon-evaluation/","Reed–Solomon 碼：把低次多項式寫成一串值"],["/principle-explorer-pages/mathematics/coding-theory/reed-solomon-errors-and-erasures/","Reed–Solomon 解碼：擦除與未知錯誤"]]},{"title":"延伸 Hamming、完美碼與 Reed–Muller 碼","href":"/principle-explorer-pages/mathematics/units/extended-and-perfect-codes-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/coding-theory/extended-hamming-and-q-ary-codes/","延伸 Hamming 碼與 SECDED"],["/principle-explorer-pages/mathematics/coding-theory/perfect-and-golay-codes/","完美碼與 Golay 碼"],["/principle-explorer-pages/mathematics/coding-theory/reed-muller-codes/","Reed–Muller 碼與布林多項式"]]},{"title":"有限體與代數解碼","href":"/principle-explorer-pages/mathematics/units/polynomial-codes-and-decoding-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/coding-theory/finite-field-extensions-for-codes/","擴張有限體的多項式運算"],["/principle-explorer-pages/mathematics/coding-theory/cyclic-codes-and-crc/","循環碼、生成多項式與 CRC"],["/principle-explorer-pages/mathematics/coding-theory/bch-designed-distance-and-decoding/","BCH 碼的設計距離與雙錯解碼"],["/principle-explorer-pages/mathematics/coding-theory/reed-solomon-welch-berlekamp/","Welch–Berlekamp 的 Reed–Solomon 解碼"]]},{"title":"重量分布、碼界與 MDS 構造","href":"/principle-explorer-pages/mathematics/units/weight-distributions-and-code-bounds-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/coding-theory/weight-enumerators-macwilliams/","碼重枚舉式與 MacWilliams 恆等式"],["/principle-explorer-pages/mathematics/coding-theory/gilbert-varshamov-plotkin-griesmer/","Gilbert–Varshamov、Plotkin 與 Griesmer 界"],["/principle-explorer-pages/mathematics/coding-theory/latin-squares-and-mds-codes/","互相正交拉丁方與 MDS 碼"]]},{"title":"稀疏同位檢查與迭代解碼","href":"/principle-explorer-pages/mathematics/units/sparse-parity-and-iterative-decoding-unit/","optional":true,"articles":[["/principle-explorer-pages/mathematics/coding-theory/ldpc-erasure-peeling/","LDPC、Tanner 圖與擦除剝除解碼"]]}]},
{domain:'資工',id:'algorithms',openingQuestion:'同一個數出現兩次，電腦要怎麼找到排在前面的那一個？',title:'演算法',href:'/principle-explorer-pages/algorithms/foundations/',units:[{title:'演算法正確性與效率',href:'/principle-explorer-pages/algorithms/correctness/',articles:[['/principle-explorer-pages/algorithms/correctness/','演算法正確性與時間複雜度']]},{title:'縮小問題與分治',href:'/principle-explorer-pages/algorithms/divide/',articles:[['/principle-explorer-pages/algorithms/divide/','分治法：二分搜尋與合併排序']]},{title:'從貪婪選擇到動態規劃',href:'/principle-explorer-pages/algorithms/units/optimization/',articles:[['/principle-explorer-pages/algorithms/interval-scheduling/','區間排程：貪婪選擇與交換論證'],['/principle-explorer-pages/algorithms/weighted-interval-scheduling/','加權區間排程與動態規劃'],['/principle-explorer-pages/algorithms/zero-one-knapsack/','0/1 背包問題與動態規劃']]},{title:'圖搜尋與最短路徑',href:'/principle-explorer-pages/algorithms/units/shortest-paths/',articles:[['/principle-explorer-pages/algorithms/bfs-shortest-path/','廣度優先搜尋（BFS）與無權圖最短路徑'],['/principle-explorer-pages/algorithms/dijkstra-shortest-path/','Dijkstra 演算法與非負權重最短路徑'],['/principle-explorer-pages/algorithms/bellman-ford/','Bellman–Ford 演算法與負環偵測'],["/principle-explorer-pages/algorithms/dfs-directed-cycles/","深度優先搜尋（DFS）與有向環偵測"],["/principle-explorer-pages/algorithms/topological-sort/","拓樸排序：把有向圖的先後限制排成順序"],["/principle-explorer-pages/algorithms/dag-shortest-path/","有向無環圖的最短路徑：依拓樸順序鬆弛"],["/principle-explorer-pages/algorithms/johnson-all-pairs-shortest-path/","Johnson 演算法與全點對最短路徑"]],extensions:[['/principle-explorer-pages/algorithms/shortest-path-method-check/','最短路徑演算法的選擇與結果判讀']]},{"title":"最小生成樹與並查集","href":"/principle-explorer-pages/algorithms/units/minimum-spanning-trees/","articles":[["/principle-explorer-pages/algorithms/minimum-spanning-tree/","最小生成樹：怎樣把所有點接起來最省？"],["/principle-explorer-pages/algorithms/kruskal-union-find/","Kruskal 與並查集：最便宜的邊何時要跳過？"],["/principle-explorer-pages/algorithms/prim-minimum-spanning-tree/","Prim 演算法：用最輕跨割邊長出最小生成樹"]]},{"title":"網路流與最小割","href":"/principle-explorer-pages/algorithms/units/network-flow/","articles":[["/principle-explorer-pages/algorithms/network-flow/","網路流、殘餘網路與增廣路"],["/principle-explorer-pages/algorithms/max-flow-min-cut/","最大流最小割與 Edmonds–Karp"],["/principle-explorer-pages/algorithms/bipartite-matching-via-flow/","二分圖最大匹配：把配對轉成最大流"],["/principle-explorer-pages/algorithms/edge-disjoint-paths/","邊不相交路徑與單位容量最大流"]]}]},
{domain:'資工',id:'computer-vision',openingQuestion:'影像裡兩段黑線只有角碰在一起，該算一道刮痕，還是兩道？',title:'電腦視覺與數位影像處理',href:'/principle-explorer-pages/computer-vision/',units:[{title:'影像表示、遮罩與區域',href:'/principle-explorer-pages/computer-vision/image-regions/',articles:[['/principle-explorer-pages/computer-vision/pixel-connectivity/','灰階門檻、像素連通性與連通元件'],['/principle-explorer-pages/computer-vision/region-measurement/','區域面積與外接框']]},{title:'灰階映射與直方圖',href:'/principle-explorer-pages/computer-vision/intensity-mapping/',articles:[["/principle-explorer-pages/computer-vision/gray-level-mapping/","灰階映射與對比拉伸"],["/principle-explorer-pages/computer-vision/histogram-equalization/","直方圖、累積分布與等化"]]},{title:'空間濾波與邊緣',href:'/principle-explorer-pages/computer-vision/spatial-filtering-unit/',articles:[["/principle-explorer-pages/computer-vision/spatial-filtering/","空間濾波：鄰域、相關與卷積"],["/principle-explorer-pages/computer-vision/sobel-edges/","Sobel：用兩個方向的灰階差找邊緣"]]},{title:'影像分割',href:'/principle-explorer-pages/computer-vision/thresholding-unit/',articles:[["/principle-explorer-pages/computer-vision/global-thresholding/","從直方圖選門檻：反覆分組與 Otsu"],["/principle-explorer-pages/computer-vision/local-thresholding/","光照不均時，讓門檻跟著位置走"],["/principle-explorer-pages/computer-vision/region-growing/","區域成長與切分合併"],["/principle-explorer-pages/computer-vision/clustering-superpixels/","從 K-means 分群到 SLIC 超像素"],["/principle-explorer-pages/computer-vision/graph-cut-segmentation/","圖割分割：把影像切成前景和背景"],["/principle-explorer-pages/computer-vision/watershed-segmentation/","形態分水嶺：從高度圖找到區域邊界"]] ,extensions:[["/principle-explorer-pages/computer-vision/segmentation-comparison/","實拍練習：兩枚相接的硬幣"]]},{title:'影像中的運動',href:'/principle-explorer-pages/computer-vision/motion-unit/',articles:[["/principle-explorer-pages/computer-vision/frame-differencing/","影格差分與參考背景"]],extensions:[["/principle-explorer-pages/computer-vision/motion-frequency/","從相位變化讀出影格位移"]] }]}
];
const normalize=s=>s.split('#')[0].replace(/index\.html$/,'').replace(/\.html$/,'').replace(/\/$/,'')||'/';const path=normalize(location.pathname);
let course=null,unit=null,current=null,index=-1,extension=false,curriculumLab=null;
for(const c of courses){for(const u of c.units){const i=u.articles.findIndex(x=>normalize(x[0])===path);if(i>=0){course=c;unit=u;current=u.articles[i];index=i;break;}const option=u.extensions?.find(x=>normalize(x[0])===path);if(option){course=c;unit=u;current=option;extension=true;break;}const lab=u.labs?.find(item=>normalize(item.href)===path);if(lab){course=c;unit=u;curriculumLab=lab;break;}if(normalize(u.href)===path){course=c;unit=u;}}if(current||curriculumLab)break;if(normalize(c.href)===path&&path!='/principle-explorer-pages/courses')course=c;}
const diagnosticPaths={'/principle-explorer-pages/mathematics/units/simultaneous/check':'/principle-explorer-pages/mathematics/units/simultaneous/','/principle-explorer-pages/mathematics/units/divisibility/check':'/principle-explorer-pages/mathematics/units/divisibility/','/principle-explorer-pages/materials/selection/check':'/principle-explorer-pages/materials/selection/','/principle-explorer-pages/materials/order/check':'/principle-explorer-pages/materials/order/','/principle-explorer-pages/materials/diffusion/check':'/principle-explorer-pages/materials/diffusion/','/principle-explorer-pages/materials/defects/check':'/principle-explorer-pages/materials/defects/','/principle-explorer-pages/materials/bonding/check':'/principle-explorer-pages/materials/bonding/','/principle-explorer-pages/materials/crystal-structure/check':'/principle-explorer-pages/materials/crystal-structure/','/principle-explorer-pages/mathematics/logic-proof/check':'/principle-explorer-pages/mathematics/logic-proof/','/principle-explorer-pages/materials/thermodynamics/check':'/principle-explorer-pages/materials/thermodynamics/','/principle-explorer-pages/mathematics/units/recurrence/check':'/principle-explorer-pages/mathematics/units/recurrence/','/principle-explorer-pages/mathematics/units/graphs/check':'/principle-explorer-pages/mathematics/units/graphs/'};let diagnostic=false;if(diagnosticPaths[path]){for(const c of courses)for(const u of c.units)if(u.href===diagnosticPaths[path]){course=c;unit=u;diagnostic=true;}}
const diagnosticReadbacks={
 "/principle-explorer-pages/mathematics/units/simultaneous/check":[
  ["共同時程的起點與間隔", "代回條件，找出全部重複解", "/principle-explorer-pages/mathematics/number-theory/crt/#period"],
  ["新餘數能否併入舊條件", "逐步合併時保留目前解集", "/principle-explorer-pages/mathematics/number-theory/crt-fold/#carry"],
  ["更正單一餘數時怎麼沿用舊解", "用權重隔開各條餘數的變動", "/principle-explorer-pages/mathematics/number-theory/crt-weights/#weights"]
 ],
 "/principle-explorer-pages/mathematics/units/divisibility/check":[
  ["找到一種換法，怎麼證明已經最少？", "用貝祖等式判斷可達到哪些值", "/principle-explorer-pages/mathematics/number-theory/bezout/#targets"],
  ["改寫數字後，怎麼核對紀錄還同餘？", "檢查兩數的差是否被模數整除", "/principle-explorer-pages/mathematics/number-theory/congruence/#definition"],
  ["什麼時候可以用逆元還原？", "用最大公因數判斷逆元是否存在", "/principle-explorer-pages/mathematics/number-theory/inverse/#criterion"],
  ["同一個乘數下，為什麼有的查詢有解？", "用整除條件先判斷線性同餘有沒有解", "/principle-explorer-pages/mathematics/number-theory/linear/#exist"]
 ],
 "/principle-explorer-pages/materials/selection/check":[
  ["同樣伸長限制，怎麼比較拉桿？", "把兩根桿調到同一個剛性門檻", "/principle-explorer-pages/materials/selection/tie-rod.html#fair"],
  ["熱膨脹後，縫隙剩多少？", "把溫差與材料係數換成自由伸長", "/principle-explorer-pages/materials/selection/bimetal.html#length"],
  ["知道彎曲方向，就能判斷有沒有擋到？", "從自由長差判方向，辨認位移需要的條件", "/principle-explorer-pages/materials/selection/bimetal.html#why"]
 ],
 "/principle-explorer-pages/materials/order/check":[
  ["看到相近間距，怎麼再查長程規律？", "試著平移整段圖樣，觀察重合範圍", "/principle-explorer-pages/materials/order/silica.html#translate-task"],
  ["晶相比例應該除以總質量還是總體積？", "核對結晶度的分母與單位", "/principle-explorer-pages/materials/order/polymer.html#balance"],
  ["局部棒軸整齊，怎麼比較兩個觀測窗？", "分開看棒軸方向與中心位置", "/principle-explorer-pages/materials/order/nematic.html#order"]
 ],
 "/principle-explorer-pages/materials/diffusion/check":[
  ["單顆原子向右，怎麼判斷整面的淨通量？", "同時清點兩方向穿越截面的粒子", "/principle-explorer-pages/materials/diffusion/jumps.html#plane"],
  ["薄層中的原子為什麼累積或流失？", "用兩面通量差算薄層的收支", "/principle-explorer-pages/materials/diffusion/profile.html#balance"],
  ["什麼時候還能忽略試片背面？", "核對半無限體近似的邊界條件", "/principle-explorer-pages/materials/diffusion/profile.html#model"],
  ["溫度和時間都變了，怎麼比較擴散深度？", "用同一濃度門檻比較擴散尺度", "/principle-explorer-pages/materials/diffusion/profile.html#scaling"]
 ],
 "/principle-explorer-pages/materials/defects/check":[
  ["原子總數正確，怎麼查空位？", "先定義原本應被佔據的位點", "/principle-explorer-pages/materials/defects/vacancies.html#reference"],
  ["兩條滑移痕跡接得上，還要看什麼？", "判斷滑移傳遞需要哪些觀察", "/principle-explorer-pages/materials/defects/grains.html#evidence"],
  ["退火後的強度和原本冷加工量怎麼分？", "確認冷加工百分比的幾何定義", "/principle-explorer-pages/materials/defects/cold-work.html#reduction"],
  ["為什麼一顆變小，整體平均卻變大？", "分開比較單顆與平均晶粒尺寸", "/principle-explorer-pages/materials/defects/growth.html#size"]
 ],
 "/principle-explorer-pages/materials/bonding/check":[
  ["位能井的深度和形狀各能說明什麼？", "從井底曲率理解鍵剛性", "/principle-explorer-pages/materials/bonding/equilibrium.html#spring"],
  ["多出來的電子會怎麼改變鍵級？", "追蹤成鍵與反鍵軌域的填入順序", "/principle-explorer-pages/materials/bonding/overlap.html#fill"],
  ["知道離子電荷，能推出幾配位嗎？", "從食鹽晶體的幾何數最近鄰", "/principle-explorer-pages/materials/bonding/ionic.html#rocksalt"],
  ["通電的觀察足以辨認鍵結嗎？", "從可用電子狀態判斷能否導電", "/principle-explorer-pages/materials/bonding/metal.html#states"],
  ["聚合物的鏈內與鏈間怎麼分？", "沿原子連接分辨分子內與分子間作用", "/principle-explorer-pages/materials/bonding/secondary.html#between"]
 ],
 "/principle-explorer-pages/materials/crystal-structure/check":[
  ["換了原子種類，平移還能算重合嗎？", "用晶格與基底描述交替排列", "/principle-explorer-pages/materials/crystal-basics/#unitBasis"],
  ["胞內分攤數和最近鄰數怎麼分？", "從距離找最近鄰，再與胞內計數比較", "/principle-explorer-pages/materials/depth/#neighbor"],
  ["沿斜軸走半格，怎麼換成直角座標？", "把基底向量依分率係數相加", "/principle-explorer-pages/materials/depth/#oblique"],
  ["堆積率相同，怎麼判斷堆疊順序？", "比較 HCP 與 FCC 的密堆積層", "/principle-explorer-pages/materials/structure/#stack"]
 ],
 "/principle-explorer-pages/mathematics/logic-proof/check":[
  ["「若 P 則 Q」在哪種情況為假？", "用蘊涵的反例核對真值", "/principle-explorer-pages/logic/propositions/#l2"],
  ["交換兩個量詞的順序，能共用一個選擇嗎？", "用有限配對表比較量詞順序", "/principle-explorer-pages/logic/quantifiers/#l4"],
  ["怎麼判斷後件成立能否推出前件？", "用反模型測試推理規則", "/principle-explorer-pages/logic/normal.html#sound"],
  ["空子句與空子句集合怎麼分？", "分清空析取和空合取", "/principle-explorer-pages/logic/normal.html#empty-clause"]
 ],
 "/principle-explorer-pages/materials/thermodynamics/check":[
  ["絕熱與等溫要用什麼條件區分？", "核對絕熱邊界允許哪些能量交換", "/principle-explorer-pages/materials/thermodynamics/lesson-1.html#一塊試片放進爐子後誰是系統"],
  ["膨脹時，功在能量帳上是什麼符號？", "沿 P–V 圖追蹤膨脹功", "/principle-explorer-pages/materials/thermodynamics/lesson-2.html#一條-pv-曲線能告訴我們什麼"],
  ["定壓過程何時可以用 Q＝ΔH？", "核對把熱量寫成焓差的條件", "/principle-explorer-pages/materials/thermodynamics/lesson-3.html#焓-h把-u-與-pv-放在同一個狀態量裡"],
  ["同一對起終點，怎麼列出兩條路的熱與功？", "逐段列能量帳，檢查等容段做功", "/principle-explorer-pages/materials/thermodynamics/lesson-4.html#calculate-paths"]
 ],
 "/principle-explorer-pages/mathematics/units/recurrence/check":[
  ["花紋選擇應該乘在哪一項？", "用最後一塊長片或短片分組計數", "/principle-explorer-pages/mathematics/recurrence/#define"],
  ["二階遞迴只驗一個起始值夠嗎？", "從兩個初始值推二階定義的唯一性", "/principle-explorer-pages/mathematics/second-order/#two"],
  ["剩餘格數一樣，就能共用快取嗎？", "辨認哪些資訊必須留在狀態中", "/principle-explorer-pages/mathematics/memoization/#limits"],
  ["換規則後，舊的閉式能算到哪一輪？", "回到規則與初始值核對適用輪次", "/principle-explorer-pages/mathematics/recurrence-formula/#round"],
  ["怎麼把每輪新增量和初始項寫入生成函數？", "展開級數並補回初始項", "/principle-explorer-pages/mathematics/generating-functions/#initial"]
 ],
 "/principle-explorer-pages/mathematics/units/graphs/check":[
  ["重畫或改名後，怎麼確認接線相同？", "比較頂點配對和邊的對應", "/principle-explorer-pages/mathematics/graph-basics/#redraw"],
  ["分別拆都有替代路，能同時拆嗎？", "刪邊後重查端點間的替代路徑", "/principle-explorer-pages/mathematics/graph-bridges/#ends"],
  ["加一條線形成迴路後，哪條舊線可以拆？", "沿樹上唯一的路找出新增迴路", "/principle-explorer-pages/mathematics/graph-trees/#unique"],
  ["新衝突能重排，還是已經無解？", "用奇迴路證明二著色不可行", "/principle-explorer-pages/mathematics/graph-bipartite/#odd"],
  ["橋碰到同一個面兩次，邊界要怎麼數？", "用面邊界的走法核對每一次經過", "/principle-explorer-pages/mathematics/graph-nonplanar/#sides"],
  ["邊數符合上限，還能怎麼檢查平面性？", "確認邊數上限能排除哪些情況", "/principle-explorer-pages/mathematics/graph-nonplanar/#practice"],
  ["拆線後逐邊走，起點終點要在哪裡？", "找出度數為奇數的站", "/principle-explorer-pages/mathematics/graph-euler-trails/#parity"],
  ["拆掉一條線，最少顏色數會變嗎？", "一起核對下界和一種可行著色", "/principle-explorer-pages/mathematics/graph-coloring/#bounds"],
  ["時段總數夠，為什麼仍可能排不進去？", "找出共用時段不足的小組", "/principle-explorer-pages/mathematics/graph-matching/#hall"]
 ]
};
const a=(href,label,cls='')=>{const x=document.createElement('a');x.href=href;x.textContent=label;if(cls)x.className=cls;return x;};
const main=document.querySelector('main'), hub=document.getElementById('hub-paths');
const knownDomains=new Map([['材料科學','domain-materials'],['數學','domain-math'],['資工','domain-cs'],['工程','domain-engineering']]);
const offered=new Set(courses.map(c=>c.domain));
const domains=[...new Set([...knownDomains.keys(),...offered])].filter(name=>offered.has(name));
const domainId=name=>knownDomains.get(name)||'domain-extra-'+(domains.indexOf(name)+1);
const ownHref=href=>normalize(href)===path&&!href.includes('#');
const coreUnits=c=>c.units.filter(u=>!u.optional);
const make=(tag,cls,word)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(word)node.textContent=word;return node;};
const courseScope=c=>'course:'+c.id;
const unitScope=u=>'unit:'+u.href;
const searchUrl=scope=>'/principle-explorer-pages/courses/?'+new URLSearchParams({scope})+'#find-topic';
const completedKey='principle-lab-completed-v1';
const courseArticles = c => new Set(c.units.flatMap(unit =>
  [...unit.articles, ...(unit.extensions || [])].map(([href]) => normalize(href))
));
const allArticles = new Set(courses.flatMap(c => [...courseArticles(c)]));
function completedArticles(){
 try{
  const saved=globalThis.window?.readingSync?.readProgress()??JSON.parse(localStorage.getItem(completedKey)||'[]');
  return new Set(Array.isArray(saved)?saved.filter(item=>typeof item==='string').map(normalize):[]);
 }catch{return new Set();}
}

function readingState(entries,seen){
 const firstUnread=entries.find(([href])=>!seen.has(normalize(href)));
 const done=entries.filter(([href])=>seen.has(normalize(href))).length;
 return {done,total:entries.length,firstUnread};
}

function nextUnreadLesson(href,seen){
 const route=normalize(href);
 if(!seen.has(route))return null;
 for(const entry of courses){
  const articles=coreUnits(entry).flatMap(unit=>unit.articles);
  const index=articles.findIndex(([path])=>normalize(path)===route);
  if(index>=0)return articles.slice(index+1).find(([path])=>!seen.has(normalize(path)))||null;
 }
 return null;
}

const progressViews=[];
function renderReadingState(){
 const seen=completedArticles();
 for(const view of progressViews)view(seen);
}

function watchArticleEnd(target,onRead){
 let previousY=window.scrollY,frame=0;
 const reset=()=>{previousY=window.scrollY;};
 const check=()=>{
  frame=0;
  const movedDown=window.scrollY>previousY;
  reset();
  if(!movedDown||document.hidden||document.readyState!=='complete')return;
  const {top,bottom,height}=target.getBoundingClientRect();
  const visible=Math.min(bottom,window.innerHeight)-Math.max(top,0);
  if(!height||visible<Math.min(height,48))return;
  stop();
  onRead();
 };
 const onScroll=()=>{if(!frame)frame=requestAnimationFrame(check);};
 function stop(){
  window.removeEventListener('scroll',onScroll);
  window.removeEventListener('pageshow',reset);
  cancelAnimationFrame(frame);
 }
 // Ignore the position restored when opening the page or returning via browser history.
 window.addEventListener('pageshow',reset);
 window.addEventListener('scroll',onScroll,{passive:true});
 return stop;
}

function addReadingBadge(link,entries){
 const badge=make('span','reading-status-badge');
 badge.hidden=true;
 const title=link.querySelector('.directory-copy > strong')||link;
 title.append(badge);
 progressViews.push(seen=>{
  const {done,total}=readingState(entries,seen);
  badge.hidden=done===0;
  if(done)badge.textContent=total===1?'已讀':'已讀 '+done+'／'+total;
 });
}

const legacySystemVerilogReads = {"/principle-explorer-pages/systemverilog/lessons/modules-and-waves":["/principle-explorer-pages/systemverilog/module-hierarchy","/principle-explorer-pages/systemverilog/rtl-first-step","/principle-explorer-pages/systemverilog/simulation-time","/principle-explorer-pages/systemverilog/testbench-structure"],"/principle-explorer-pages/systemverilog/lessons/numbers-and-operators":["/principle-explorer-pages/systemverilog/rtl-expressions","/principle-explorer-pages/systemverilog/width-four-state"],"/principle-explorer-pages/systemverilog/lessons/arrays-and-types":["/principle-explorer-pages/systemverilog/named-types","/principle-explorer-pages/systemverilog/packed-records","/principle-explorer-pages/systemverilog/packed-unpacked"],"/principle-explorer-pages/systemverilog/lessons/routines-and-scope":["/principle-explorer-pages/systemverilog/function-task","/principle-explorer-pages/systemverilog/packages","/principle-explorer-pages/systemverilog/scope-lifetime"],"/principle-explorer-pages/systemverilog/lessons/combinational":["/principle-explorer-pages/systemverilog/combinational-decisions","/principle-explorer-pages/systemverilog/decision-qualifiers"],"/principle-explorer-pages/systemverilog/lessons/sequential-fsm":["/principle-explorer-pages/systemverilog/clocked-assignments","/principle-explorer-pages/systemverilog/fsm-encoding","/principle-explorer-pages/systemverilog/state-machine"],"/principle-explorer-pages/systemverilog/lessons/directed-sampling":["/principle-explorer-pages/systemverilog/directed-test","/principle-explorer-pages/systemverilog/sampling","/principle-explorer-pages/systemverilog/testbench-structure"],"/principle-explorer-pages/systemverilog/lessons/pipeline-scoreboard":["/principle-explorer-pages/systemverilog/due-queue","/principle-explorer-pages/systemverilog/pipeline-scoreboard","/principle-explorer-pages/systemverilog/testbench-containers"],"/principle-explorer-pages/systemverilog/lessons/ready-valid-buffer":["/principle-explorer-pages/systemverilog/elastic-buffer","/principle-explorer-pages/systemverilog/ready-valid"],"/principle-explorer-pages/systemverilog/lessons/sva":["/principle-explorer-pages/systemverilog/assertion-basics","/principle-explorer-pages/systemverilog/assertion-window","/principle-explorer-pages/systemverilog/sampled-values","/principle-explorer-pages/systemverilog/stall-assertion"],"/principle-explorer-pages/systemverilog/lessons/functional-coverage":["/principle-explorer-pages/systemverilog/coverage-closure","/principle-explorer-pages/systemverilog/covergroup-basics","/principle-explorer-pages/systemverilog/stall-assertion"],"/principle-explorer-pages/systemverilog/lessons/objects-and-transactions":["/principle-explorer-pages/systemverilog/class-basics","/principle-explorer-pages/systemverilog/transaction-snapshot"],"/principle-explorer-pages/systemverilog/lessons/constrained-random":["/principle-explorer-pages/systemverilog/constrained-stimulus","/principle-explorer-pages/systemverilog/constraint-ordering","/principle-explorer-pages/systemverilog/seeded-stimulus","/principle-explorer-pages/systemverilog/weighted-random"],"/principle-explorer-pages/systemverilog/lessons/concurrent-handoff":["/principle-explorer-pages/systemverilog/mailbox-handoff","/principle-explorer-pages/systemverilog/process-coordination","/principle-explorer-pages/systemverilog/thread-signaling"],"/principle-explorer-pages/systemverilog/lessons/interface-testbench":["/principle-explorer-pages/systemverilog/interface-roles","/principle-explorer-pages/systemverilog/verification-roles"]};
function migrateSystemVerilogReads(){
 try{
  const key='principle-lab-sv-curriculum-v1';
  if(localStorage.getItem(key))return;
  const seen=completedArticles();
  for(const [article,oldPaths] of Object.entries(legacySystemVerilogReads)){
   if(oldPaths.length&&oldPaths.every(prior=>seen.has(prior)))seen.add(article);
  }
  localStorage.setItem(completedKey,JSON.stringify([...seen]));
  localStorage.setItem(key,'1');
 }catch{}
}
// 已讀紀錄讀不出來時，先留一份原值，後面的改寫才不會把它蓋掉。
function keepDamagedReads(){
 try{
  const raw=localStorage.getItem(completedKey);
  if(raw===null)return;
  try{if(Array.isArray(JSON.parse(raw)))return;}catch{}
  localStorage.setItem(completedKey+'-damaged',raw);
 }catch{}
}
keepDamagedReads();
migrateSystemVerilogReads();
// A completed single-page logic lesson stays completed after the split.
function migrateSplitLogicReads(){
 try{
  const key='principle-lab-logic-split-v1';
  if(localStorage.getItem(key))return;
  const seen=completedArticles();
  if(seen.has('/principle-explorer-pages/logic')){
   for(const route of ['/principle-explorer-pages/logic/propositions','/principle-explorer-pages/logic/quantifiers','/principle-explorer-pages/logic/proof-methods','/principle-explorer-pages/logic/induction'])seen.add(route);
   localStorage.setItem(completedKey,JSON.stringify([...seen]));
  }
  localStorage.setItem(key,'1');
 }catch{}
}
migrateSplitLogicReads();
function refreshOnStorage(key,update){
 window.addEventListener('storage',event=>{if(event.key===key||event.key===null)update();});
 window.addEventListener('pageshow',event=>{if(event.persisted)update();});
}
// Shared curriculum chrome is opt-in by real catalogue membership, not by matching a directory string.
// A one-article unit may intentionally use its article URL. In that case the reader always wins.
const mathLabView=Boolean(main?.dataset.mathLab);
if(mathLabView){
 const entry=courses.find(item=>item.id===main.dataset.mathLabCourse);
 const parent=entry?.units.find(item=>item.href===main.dataset.mathLabUnit);
 if(parent){course=entry;unit=parent;}
}
const labActivityView=Boolean(mathLabView||curriculumLab);
const atlasRole=!main||!main.querySelector('h1')?null:hub?'overview':!course?null:labActivityView?'lab':diagnostic?'diagnostic':current?'article':unit?'unit':'course';
const briefUnit=atlasRole==='unit'&&main.classList.contains('unit-brief');
const isHardwareCourse=course?.id==='systemverilog'||course?.id==='uvm';
const roadmapUnit=atlasRole==='unit'&&main.classList.contains('unit-roadmap');
const courseUnitMenu=Boolean(current&&!unit.optional&&ownHref(unit.href)&&coreUnits(course).length>1);

const hardwareLabs=[
  {number:'01', href:'/principle-explorer-pages/uvm/capstone/', title:'替換監看器並驗證測試收尾', section:'#setup',
    units:['/principle-explorer-pages/systemverilog/uvm-completion/','/principle-explorer-pages/systemverilog/uvm-config/','/principle-explorer-pages/systemverilog/uvm-agent/',
      '/principle-explorer-pages/systemverilog/uvm-factory/','/principle-explorer-pages/systemverilog/uvm-analysis-fifo/']},
  {number:'02', href:'/principle-explorer-pages/uvm/stimulus-lab/', title:'協調兩路序列，核對同拍進出', section:'#predict',
    units:['/principle-explorer-pages/uvm/stimulus/']},
  {number:'03', href:'/principle-explorer-pages/uvm/validation-lab/', title:'收斂三情境回歸與驗證 RAL 鏡像', section:'#regression',
    units:['/principle-explorer-pages/uvm/verification/']},
];
const practice=hardwareLabs.find(lab=>lab.units.includes(unit?.href));
function unitActivity(entry){
 if(!entry)return null;
 const optionalLab=entry.labs?.[0];
 if(optionalLab)return {href:optionalLab.href,label:'選做 Lab',title:optionalLab.title};
 const lab=hardwareLabs.find(item=>item.units.at(-1)===entry.href);
 if(lab)return {href:lab.href,label:'接著做 Lab '+lab.number,title:lab.title};
 // This diagnosis covers the early cases; the unit page also offers the later tests.
 if(entry.href==='/principle-explorer-pages/materials/selection/')return {href:entry.href+'#check',label:'單元練習',title:'裝配檢查、疲勞自測與四份試驗紀錄'};
 const route=Object.keys(diagnosticPaths).find(key=>diagnosticPaths[key]===entry.href);
 if(!route)return null;
 const href=route+(route==='/principle-explorer-pages/materials/thermodynamics/check'?'.html':'/');
 return {href,label:'做單元診斷',title:entry.title};
}
function activityHref(activity,article,section='',fromSection=''){
 if(activity.href.includes('#'))return activity.href;
 const query=new URLSearchParams({from:article[0]});
 if(fromSection)query.set('fromSection',fromSection);
 return activity.href+'?'+query+section;
}
function activityOrigin(route,from){
 if(!from)return null;
 const lab=hardwareLabs.find(entry=>normalize(entry.href)===route);
 const allowed=diagnosticPaths[route]?[diagnosticPaths[route]]:
  lab?.units??courses.flatMap(course=>course.units.filter(unit=>unit.labs?.some(item=>normalize(item.href)===route)).map(unit=>unit.href));
 if(!allowed.length)return null;
 return courses.flatMap(item=>item.units.filter(entry=>allowed.includes(entry.href)))
  .flatMap(entry=>entry.articles).find(([href])=>href===from)||null;
}
if(atlasRole){document.body.dataset.atlas=atlasRole;document.body.dataset.atlasDomain=course?domainId(course.domain):'overview'}
if(course&&atlasRole)document.body.dataset.courseId=course.id;
// GitHub Pages 沒有閱讀進度伺服器，進度只存在這個瀏覽器。接上後端時再改成 true。
const hasReadingServer=false;
if(atlasRole)window.readingSyncReady=hasReadingServer
 ?import('/principle-explorer-pages/courses/reading-sync.mjs')
  .then(module=>module.readingSync.setNextLesson(nextUnreadLesson)).catch(()=>null)
 :Promise.resolve(null);
const labView=main?.classList.contains('sv-practice');
const activityQuery=new URLSearchParams(location.search);
const sourceArticle=diagnostic||labView||curriculumLab?activityOrigin(path,activityQuery.get('from')):null;
const fromSection=labView&&activityQuery.get('fromSection');
const sourceSection=fromSection&&/^[a-z][\w-]*$/i.test(fromSection)?fromSection:'';
const toSourceArticle=()=>{
 const back=a(sourceArticle[0]+'#'+(sourceSection||'reading-next'),'回原課文','ui-return');
 back.setAttribute('aria-label','回原課文 · '+sourceArticle[1]);
 return back;
};
function searchReturn(){
 const key='principle-lab-search-handoff';
 try{
  let entry=history.state?.guideSearchFrom;
  if(!entry&&document.referrer){
   const referrer=new URL(document.referrer);
   if(referrer.origin!==location.origin||normalize(referrer.pathname)!=='/principle-explorer-pages/courses')return null;
   const handoff=JSON.parse(sessionStorage.getItem(key)||'null');
   sessionStorage.removeItem(key);
   if(!handoff||handoff.expires<Date.now()||handoff.from!==referrer.pathname+referrer.search||
      handoff.results?.picked!==location.pathname+location.hash)return null;
   entry={from:handoff.from,results:handoff.results};
   history.replaceState({...history.state,guideSearchFrom:entry},'');
  }
  if(!entry)return null;
  const destination=new URL(entry.from,location.origin);
  if(destination.origin!==location.origin||normalize(destination.pathname)!=='/principle-explorer-pages/courses')return null;
  destination.hash='find-topic';
  const href=destination.pathname+destination.search+destination.hash;
  const back=a(href,'回搜尋結果','ui-return search-result-return');
  back.addEventListener('click',event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   if(history.state?.guideSearchFrom?.results?.picked===entry.results.picked&&history.length>1){
    event.preventDefault();
    history.back();
   }else try{
    sessionStorage.setItem('principle-lab-search-return',JSON.stringify({to:href,results:entry.results,expires:Date.now()+30000}));
   }catch{}
  });
  return back;
 }catch{return null;}
}
if(labView&&sourceArticle){
 const actions=main.querySelector('.lab-start-card .hardware-quick-links');
 if(actions){
   const back=toSourceArticle();
   const fallback=actions.querySelector('a[href]:not([download],[href^="#"])');
   if(fallback&&new URL(fallback.href).pathname===sourceArticle[0])fallback.replaceWith(back);
   else actions.insertBefore(back,fallback);
 }
 const results=main.querySelector('table[data-lab-results]')?.closest('.table-scroll');
 if(results){
   const back=make('p','lab-results-return');
   back.append(toSourceArticle());
   results.after(back);
 }
 const exercise=sourceSection&&document.getElementById(location.hash.slice(1));
 if(exercise&&main.contains(exercise)&&!exercise.contains(results)&&exercise.matches('details,section,article,div,h2,h3')){
   const nearbyReturn=make('p','lab-results-return');
   nearbyReturn.append(toSourceArticle());
   if(exercise.matches('h2,h3'))exercise.after(nearbyReturn);
   else exercise.append(nearbyReturn);
 }
 const ending=make('nav','hardware-quick-links');
 ending.setAttribute('aria-label','實作結束導覽');
 ending.append(toSourceArticle());
 main.append(ending);
}
const practiceStops={
  '/principle-explorer-pages/systemverilog/uvm-config': ['#uvm-config-work','介面設定範例'],
  '/principle-explorer-pages/systemverilog/uvm-agent': ['#uvm-agent-work','主動與被動代理範例'],
  '/principle-explorer-pages/systemverilog/uvm-factory': ['#factory','替換監看器'],
  '/principle-explorer-pages/systemverilog/uvm-analysis-fifo': ['#stage-4','核對測試收尾'],
  '/principle-explorer-pages/uvm/register-model': ['#ral','驗證 RAL 鏡像'],
};
let lessonPractice;
if(current&&practice){
  const [section,label]=practiceStops[path]||[practice.section,'實作與範例'];
  lessonPractice={href:activityHref(practice,current,section),label:'Lab '+practice.number+' · '+label};
  for(const link of main.querySelectorAll('a[href]')){
    if(link.origin!==location.origin||link.search)continue;
    const destination=hardwareLabs.find(lab=>normalize(lab.href)===normalize(link.pathname));
    if(destination===practice||(course.id==='systemverilog'&&destination?.href.startsWith('/principle-explorer-pages/systemverilog/'))){
      const origin=link.closest('section[id],article[id],.sv-inline-exercise[id]');
      link.href=activityHref(destination,current,link.hash,origin?.id);
    }
  }
  const shortcuts=make('nav','lesson-quick-links');
  shortcuts.setAttribute('aria-label','本篇實作');
  shortcuts.append(a(lessonPractice.href,lessonPractice.label));
  const intro=main.querySelector('.sv-lesson-goal')||main.querySelector('header');
  intro?.after(shortcuts);
}
document.body.classList.add('course-unified');
document.documentElement.classList.add('course-unified-root');
if(current&&main){
  document.body.classList.add('course-reader');
  const h1=main.querySelector('h1'),hero=h1?.closest('.hero,header');
  hero?.classList.add('reader-hero');
  if(h1?.parentElement===main)main.classList.add('reader-direct');
}
if(current||labView){
  const disclosureSelector='details:is(.materials-activity,[data-reading-details])';
  if(main.querySelector(disclosureSelector)){
    // Existing bookmarks to a particular figure or control should still reveal it.
    const revealActivity=()=>{
      let id;
      try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}
      const target=document.getElementById(id);
      let activity=target?.closest(disclosureSelector),opened=false;
      while(activity&&main.contains(activity)){
        if(!activity.open){activity.open=true;opened=true;}
        activity=activity.parentElement.closest(disclosureSelector);
      }
      if(opened&&target.getClientRects().length)target.scrollIntoView({block:'start',behavior:'instant'});
    };
    window.addEventListener('hashchange',revealActivity);
    revealActivity();
  }
}
function appendDiagnosticReview(rows) {
  const review=make('section','diagnostic-review');
  review.id='diagnostic-review';
  review.tabIndex=-1;
  const heading=make('h2','','回讀重點');
  heading.id='diagnostic-review-title';
  heading.setAttribute('data-toc-omit','');
  review.setAttribute('aria-labelledby',heading.id);

  const table=make('table');
  table.dataset.readingTable='standard';
  table.setAttribute('aria-labelledby',heading.id);
  const header=table.createTHead().insertRow();
  for(const label of ['遇到的問題','回讀章節']){
    const cell=make('th','',label);
    cell.scope='col';
    header.append(cell);
  }
  const body=table.createTBody();
  for(const [question,label,href] of rows){
    const row=body.insertRow();
    const prompt=make('th','',question);
    prompt.scope='row';
    row.append(prompt);
    row.insertCell().append(a(href,label,'diagnostic-readback'));
  }
  review.append(heading,table);
  main.append(review);
  return '#'+review.id;
}
function prepareDiagnostic() {
  main.classList.add('diagnostic-page');
  const title=main.querySelector('h1');
  const intro=title.closest('header,.hub-intro');
  const oldMenu=main.querySelector('nav:is(.rd-nav,.case-nav,.case-index,.cases-nav)');
  const contents=make('details','diagnostic-contents');
  contents.id='diagnostic-contents';
  const toggle=make('summary','','題目目錄');
  contents.append(toggle);
  const menu=oldMenu||make('nav');
  menu.setAttribute('aria-label','題目目錄');
  contents.append(menu);
  if(!oldMenu){
    const sections=[...main.querySelectorAll(':scope > section')];
    const grouped=sections.filter(section=>['questions','review-problems','integrated-crystal'].includes(section.id));
    for(const [index,section] of (grouped.length?grouped:sections).entries()){
      const heading=section.querySelector('h2');
      if(!heading)continue;
      if(!section.id)section.id='question-'+(index+1);
      menu.append(a('#'+section.id,heading.textContent));
    }
  }
  for(const link of menu.querySelectorAll('a[href^="#"]')){
    const section=document.getElementById(link.hash.slice(1));
    if(section)section.classList.add('diagnostic-case');
  }
  const reviewRows=diagnosticReadbacks[path];
  const reviewHref=reviewRows?.length?appendDiagnosticReview(reviewRows):null;
  const actions=make('div','diagnostic-actions');
  actions.append(contents);
  if(reviewHref)actions.append(a(reviewHref,'回讀重點','diagnostic-review-jump'));
  if(intro){
    intro.classList.add('diagnostic-intro');
    intro.after(actions);
  }else{
    // The original first-law check places its introduction directly in main.
    title.nextElementSibling.after(actions);
    for(const legacy of main.querySelectorAll('.lesson-nav'))legacy.hidden=true;
  }
  for(const link of main.querySelectorAll('.diagnostic-case a[href]')){
    if(link.hash===link.getAttribute('href')||link.origin!==location.origin)continue;
    if(unit.articles.some(([href])=>normalize(href)===normalize(link.pathname)))
      link.classList.add('diagnostic-readback');
  }
  const footer=make('nav','diagnostic-footer');
  footer.setAttribute('aria-label','診斷結束導覽');
  const contentsHref='#'+contents.id;
  if(sourceArticle)footer.append(toSourceArticle());
  footer.append(a(unit.href,'← 返回單元'),a(contentsHref,'回到題目目錄'));
  main.append(footer);

  const revealContents=()=>{if(location.hash===contentsHref)contents.open=true;};
  revealContents();
  window.addEventListener('hashchange',revealContents);
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]');
    if(link?.getAttribute('href')!==contentsHref||event.defaultPrevented||
      event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    // Preserve native fragment history, including a second visit to the same hash.
    contents.open=true;
    requestAnimationFrame(()=>{
      if(event.defaultPrevented||location.hash!==contentsHref)return;
      contents.scrollIntoView({block:'start',behavior:'instant'});
      toggle.focus({preventScroll:true});
    });
  });
}
if(diagnostic&&unit&&main?.querySelector('h1'))prepareDiagnostic();
if(roadmapUnit&&unit.articles.length>=4){
 const heading=main.querySelector('.unit-directory #article-directory');
 const lab=main.querySelector('.unit-directory .sv-lab-entry');
 const exercise=main.querySelector(':scope > .unit-diagnostic[id]');
 const activity=lab||exercise;
 if(heading&&activity){
   if(!activity.id)activity.id='unit-lab';
   const label=lab?'跳到 Lab':'跳到'+(exercise.querySelector('h2')?.textContent.trim()||'單元練習');
   const row=make('div','unit-directory-heading');
   heading.before(row);
   row.append(heading,a('#'+activity.id,label,'unit-activity-jump'));
 }
}
const shell=make('course-shell');
shell.innerHTML='<div class="ui-top"><a class="ui-brand" href="/principle-explorer-pages/courses/"><span aria-hidden="true">◇</span> 原理探索所</a><details class="ui-menu"><summary></summary><div class="ui-menu-body"><div class="ui-toc"><h2>本頁目錄</h2></div><details class="ui-path-fold"><summary>其他課程與單元</summary><nav class="ui-paths" aria-label="課程與單元"></nav></details></div></details></div>';
if(atlasRole&&course){
 // The discipline mark belongs to navigation; it must not add a second headline or intrude on the diagram.
 const spot=make('span','atlas-shell-domain',course.domain);shell.querySelector('.ui-brand').after(spot);
}
const gallery=document.querySelector('#latticeGallery .lattice-gallery');
if(gallery){const jumps=make('nav','ui-gallery-jumps');jumps.setAttribute('aria-label','七晶格系跳圖');gallery.querySelectorAll('.lattice-card').forEach((card,i)=>{card.id='lattice-view-'+i;jumps.append(a('#'+card.id,card.querySelector('h3').firstChild.textContent));});gallery.before(jumps);}
const toc=shell.querySelector('.ui-toc'),tocIds=new Set();
function addToc(id,label){
  if(!id||!label||tocIds.has(id))return;
  const target=document.getElementById(id),link=a('#'+id,label);
  target?.classList.add('ui-anchor');
  if(target?.matches('h3')&&tocIds.has(target.closest('section[id],article[id]')?.id)){
    link.classList.add('ui-toc-subsection');
  }
  toc.append(link);tocIds.add(id);
}
if(hub){
  toc.querySelector('h2').textContent='依領域瀏覽';
  for(const domain of domains)addToc(domainId(domain),domain);
}else if(main){
  const directory=main.querySelector('#curriculum-directory');
  const unitDirectory=directory?.closest('.unit-directory');
  if(directory&&!unitDirectory)addToc(directory.id,directory.getAttribute('aria-label'));
  if(diagnostic&&main.querySelector('#diagnostic-contents'))addToc('diagnostic-contents','題目目錄');
  main.querySelectorAll('section[id],article[id],h2[id],h3[id],details[id][data-sv-resource-group]').forEach(s=>{
    if((s.id==='article-directory'&&unitDirectory)||s.matches('[data-toc-omit]')||s.closest('.unit-guide details,[hidden]'))return;
    const resourceGroup=s.closest('details[data-sv-resource-group]');
    if(resourceGroup&&resourceGroup!==s)return;
    if(resourceGroup){
      addToc(s.id,s.querySelector('summary')?.textContent.trim());
      return;
    }
    const h=s.matches('h2,h3')?s:s.querySelector('h2,h3');
    if(h)addToc(s.id,h.textContent.trim());
  });
  if(current){
    const layout=main.parentElement,legacy=layout?.matches('.layout')?layout.querySelector(':scope > aside'):null;
    // Merge only genuine in-page heading menus. Preserve links to other pages and all static fallbacks.
    const navs=[...main.querySelectorAll(':scope > nav, .reader-hero nav'),...legacy?.querySelectorAll('nav')||[]];
    for(const nav of navs){
      // Curated lesson shortcuts supplement rather than duplicate the complete contents.
      if(nav.hasAttribute("data-lesson-shortcuts"))continue;
      const links=[...nav.querySelectorAll('a[href]')];
      const targets=links.map(l=>{const href=l.getAttribute('href');return href.startsWith('#')?document.getElementById(decodeURIComponent(href.slice(1))):null;});
      if(links.length&&targets.every(t=>t&&main.contains(t)&&!t.closest('[hidden]'))){
        targets.forEach((t,i)=>addToc(t.id,links[i].textContent.trim()));
        if(targets.every(t=>tocIds.has(t.id)))nav.hidden=true;
      }
    }
    if(legacy?.querySelector('nav')?.hidden){
      const progress=legacy.querySelector('.progress'),related=legacy.querySelector('.next');
      const readerProgress=make('details','ui-reader-progress');
      readerProgress.append(make('summary','','本篇已讀標記'));
      if(progress)readerProgress.append(progress);
      if(related)readerProgress.append(related);
      toc.after(readerProgress);
      legacy.hidden=true;
      layout.classList.add('reader-layout');
    }
    // Keep folded legacy entries in actual document order, alongside detected headings.
    [...toc.querySelectorAll('a')].sort((l,r)=>{
      const left=document.getElementById(decodeURIComponent(l.hash.slice(1)));
      const right=document.getElementById(decodeURIComponent(r.hash.slice(1)));
      return left===right?0:left.compareDocumentPosition(right)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1;
    }).forEach(l=>toc.append(l));
  }
}
const menu=shell.querySelector('.ui-menu'),summary=menu.querySelector('summary'),fold=menu.querySelector('.ui-path-fold'),paths=fold.querySelector('nav');
summary.textContent=hub?'選擇領域':tocIds.size?'本頁目錄':'瀏覽課程';
if(!tocIds.size){toc.hidden=true;fold.open=true;fold.querySelector('summary').hidden=true;}
if(lessonPractice)toc.before(a(lessonPractice.href,lessonPractice.label,'hardware-practice-jump'));
const allCourses=a('/principle-explorer-pages/courses/','所有領域與課程');
if(ownHref('/principle-explorer-pages/courses/'))allCourses.setAttribute('aria-current','page');
paths.append(allCourses);
if(hub){
  const scopes=main.querySelector('#topic-domain');
  if(scopes){
    const choices=make('optgroup');choices.label='課程';
    for(const entry of courses){
      const option=make('option','',entry.title);
      option.value=courseScope(entry);
      option.dataset.returnHref=entry.href;
      choices.append(option);
    }
    scopes.append(choices);
    const scope=new URLSearchParams(location.search).get('scope');
    const originUnit=courses.flatMap(entry=>entry.units).find(entry=>unitScope(entry)===scope);
    if(originUnit){
      const option=make('option','','本單元 · '+originUnit.title);
      option.value=scope;
      option.dataset.returnHref=originUnit.articles.some(([href])=>href===originUnit.href)?originUnit.href:originUnit.href+'#article-directory';
      scopes.append(option);
    }
  }
}
if(atlasRole==='article'||atlasRole==='diagnostic'){
  const searchUnit=unit&&!courseUnitMenu;
  const searchLink=a(searchUrl(searchUnit?unitScope(unit):courseScope(course)),searchUnit?'搜尋本單元':'搜尋本課程','ui-topic-search');
  if(tocIds.size){
    const heading=toc.querySelector('h2'),bar=make('div','ui-toc-heading');
    if(current)heading.textContent='跳到段落';
    heading.before(bar);
    bar.append(heading,searchLink);
  }else{
    fold.before(searchLink);
  }
}
const mapGroups=new Map();
if(atlasRole){
 for(const domain of domains){
  const group=make('details','atlas-domain-group'),label=make('summary','',domain),dest=make('div','atlas-domain-courses');
  group.open=course?.domain===domain;group.dataset.domain=domainId(domain);group.append(label,dest);paths.append(group);mapGroups.set(domain,dest);
 }
}
for(const c of courses){
 const list=mapGroups.get(c.domain)||paths;
 list.append(make('h3','',atlasRole?c.title:c.domain+' · '+c.title));
 const links=new Map();
 for(const route of [[c.href,c.title],...c.units.map(u=>[u.href,u.title])]){
  if(links.has(route[0]))continue;
  const link=a(...route);links.set(route[0],link);list.append(link);
  if(ownHref(route[0]))link.setAttribute('aria-current','page');
  else if(unit&&unit.href===route[0])link.setAttribute('aria-current','true');
 }
}
const optionalLabel=unit?.extensionLabel||'選讀';
// Article switching stays separate from chapter links, including in single-reading units.
function unitArticleMenu(){
 const list=make('nav','ui-unit-articles');
 list.setAttribute('aria-label',courseUnitMenu?'課程單元':'本單元文章');
 if(courseUnitMenu){
  for(const [i,entry] of coreUnits(course).entries()){
   const label=String(i+1).padStart(2,'0')+' · '+entry.title;
   const link=a(entry.href===entry.articles[0][0]?entry.href:entry.href+'#article-directory',label);
   if(ownHref(entry.href))link.setAttribute('aria-current','page');
   addReadingBadge(link,entry.articles);
   list.append(link);
  }
  return list;
 }
 const add=(entry,label)=>{
  const link=a(entry[0],label+' · '+entry[1]);
  if(ownHref(entry[0])){link.setAttribute('aria-current','page');link.append(make('span','ui-current-article','（目前篇）'));}
  addReadingBadge(link,[entry]);
  list.append(link);
 };
 unit.articles.forEach((entry,i)=>add(entry,String(i+1).padStart(2,'0')));
 for(const entry of unit.extensions||[])add(entry,optionalLabel);
 return list;
}
if(diagnostic&&unit)fold.before(unitArticleMenu());
document.body.prepend(shell);
const updateHeaderHeight = () => {
  document.documentElement.style.setProperty('--course-header-height', Math.ceil(shell.getBoundingClientRect().height) + 'px');
};
updateHeaderHeight();
if ('ResizeObserver' in window) new ResizeObserver(updateHeaderHeight).observe(shell);
shell.addEventListener('click',e=>{
  const link=e.target.closest('a');
  if(!link||e.defaultPrevented||e.button>0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  menu.open=false;
  if(link.getAttribute('href')?.startsWith('#')){
    let targetId;try{targetId=decodeURIComponent(link.hash.slice(1));}catch{return}
    const target=document.getElementById(targetId);
    if(!target)return;
    const chapter=current&&main.contains(target)&&
      (toc.contains(link)||link.matches('.reading-jumps a,.reader-resume-jump'));
    requestAnimationFrame(()=>{
      let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return}
      if(id!==targetId||e.defaultPrevented)return;
      const heading=chapter&&target.matches('section,article')?target.querySelector('h2,h3'):null;
      const focusTarget=heading||target;
      if(!focusTarget.hasAttribute('tabindex')){
        focusTarget.tabIndex=-1;
        focusTarget.addEventListener('blur',()=>focusTarget.removeAttribute('tabindex'),{once:true});
      }
      focusTarget.focus({preventScroll:true});
      // Keep the native URL and align the selected passage beneath the measured sticky header.
      if(chapter)target.scrollIntoView({block:'start',behavior:'instant'});
    });
  }
});
for(const event of ['click','focusin'])document.addEventListener(event,e=>{
  if(menu.open&&!shell.contains(e.target))menu.open=false;
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!menu.open||document.querySelector('dialog[open]'))return;
  e.preventDefault();
  const inner=document.activeElement?.closest?.('.atlas-domain-group[open]');if(inner&&fold.contains(inner)){inner.open=false;inner.querySelector('summary').focus();return;}
  if(fold.open&&fold.contains(document.activeElement)&&tocIds.size){fold.open=false;fold.querySelector('summary').focus();return;}
  menu.open=false;summary.focus({preventScroll:true});
});
if(course){
  const bar=make('div','ui-location');
  const nav=make('nav','ui-context');nav.setAttribute('aria-label','課程位置');
  const contextual=[course.title,unit&&unit.title,labActivityView?'Lab':diagnostic?'概念診斷':null].filter(Boolean);
  const compactReader=atlasRole==='article';
  const portal=atlasRole==='course'&&main.classList.contains('course-portal');
  const locationLabels=new Set(['課程總覽',course.domain,course.title,unit?.title,'課程','單元']);
  for(const label of main?.querySelectorAll('.hub-intro > .ui-eyebrow, :scope > header > .ui-eyebrow, .reader-hero > .ui-eyebrow')||[]){
    const parts=label.textContent.split(' / ').map(part=>part.trim());
    const ordinal=/^第[一二三四五六七八九十\d]+篇$/;
    const showsArticleOrder=current&&parts.includes(unit?.title)&&parts.some(p=>ordinal.test(p))&&
      parts.every(p=>locationLabels.has(p)||ordinal.test(p));
    const repeatsReaderLocation=compactReader&&parts.length===1&&(parts[0]===unit?.title||parts[0]===course.title);
    if(repeatsReaderLocation||showsArticleOrder||parts.length>1&&parts.every(part=>locationLabels.has(part)))label.hidden=true;
  }
  if(unit&&!ownHref(unit.href)){
    const articleDirectory=atlasRole==='article'&&
      (unit.articles.length>1||unit.href!==unit.articles[0][0]);
    const destination=labActivityView?unit.href+'#unit-labs':articleDirectory?unit.href+'#article-directory':unit.href;
    const back=a(destination,compactReader?unit.title:'← 回單元','ui-return');
    if(compactReader)back.setAttribute('aria-label','回文章目錄 · '+unit.title);
    nav.append(back);
  }else if(!ownHref(course.href)){
    const shortTitle=course.id==='uvm'?'UVM':course.id==='systemverilog'?'SystemVerilog':course.title;
    const back=a(course.href,compactReader?course.title:roadmapUnit?shortTitle:'← 回課程','ui-return');
    if(roadmapUnit||compactReader)back.setAttribute('aria-label','回課程 · '+course.title);
    nav.append(back);
  }
  else if(atlasRole==='course')nav.append(a('/principle-explorer-pages/courses/#'+domainId(course.domain),'回'+course.domain+'選課','ui-return'));
  else nav.append(a('/principle-explorer-pages/courses/','← 課程總覽','ui-return'));
  const backToResults=searchReturn();
  if(backToResults)nav.append(backToResults);
  if((diagnostic||curriculumLab)&&sourceArticle)nav.append(toSourceArticle());
  if(atlasRole==='course'||atlasRole==='unit'){
    const searchUnit=atlasRole==='unit';
    const search=a(searchUrl(searchUnit?unitScope(unit):courseScope(course)),searchUnit?'搜尋本單元':'搜尋本課程','directory-search');
    const searchSlot=(roadmapUnit&&main.querySelector('.unit-footer'))||nav;
    searchSlot.append(search);
  }
  if(!roadmapUnit&&!compactReader&&!portal)nav.append(make('p','ui-context-label',contextual.join(' · ')));
  if(compactReader||portal)nav.setAttribute('aria-label','課程位置 · '+contextual.join(' · '));
  if(atlasRole){
   let pos;
   if(courseUnitMenu){
    const units=coreUnits(course);
    pos='單元 '+(units.indexOf(unit)+1)+'／'+units.length;
   }else if(compactReader)pos=extension?optionalLabel:unit.articles.length>1?'第 '+(index+1)+'／'+unit.articles.length+' 篇':null;
   if(atlasRole==='unit')pos=unit.optional?'選修單元':'單元 '+(coreUnits(course).indexOf(unit)+1)+'／'+coreUnits(course).length;
   if(pos)nav.append(make('span','atlas-position',pos));
  }
  bar.append(nav);
  if(atlasRole==='article'){
    const sw=make('details','unit-switch'),toggle=make('summary','',courseUnitMenu?'課程單元':'本單元文章');
    menu.setAttribute('name','reader-navigation');sw.setAttribute('name','reader-navigation');
    sw.append(toggle,unitArticleMenu());menu.after(sw);
    sw.addEventListener('keydown',e=>{if(e.key==='Escape'&&sw.open){e.stopPropagation();sw.open=false;toggle.focus();}});
    document.addEventListener('click',e=>{if(sw.open&&!sw.contains(e.target))sw.open=false;});
    sw.addEventListener('focusout',e=>{if(e.relatedTarget&&!sw.contains(e.relatedTarget))sw.open=false;});
  }
  shell.after(bar);
}else if(labView){
  const backToResults=searchReturn();
  if(backToResults){
   const nav=make('nav','ui-context');
   nav.setAttribute('aria-label','搜尋導覽');
   const bar=make('div','ui-location');
   nav.append(backToResults);
   bar.append(nav);
   shell.after(bar);
  }
}
if(atlasRole==='course'||atlasRole==='unit'){
 const directory=main.querySelector('.unit-directory');
 const core=atlasRole==='course'?coreUnits(course).flatMap(entry=>entry.articles):unit.articles;
 const articleByPath=new Map(course.units.flatMap(entry=>[...entry.articles,...(entry.extensions||[])])
  .map(article=>[normalize(article[0]),article]));
 const unitByPath=new Map(course.units.map(entry=>[normalize(entry.href),entry]));
 for(const link of main.querySelectorAll('ol[data-directory] a.directory-row,.course-stage-copy h3 a')){
  const href=normalize(new URL(link.href).pathname);
  const isUnit=link.closest('ol[data-directory="units"],.course-stage-copy h3');
  const entry=isUnit?unitByPath.get(href):articleByPath.get(href);
  if(entry)addReadingBadge(link,isUnit?entry.articles:[entry]);
 }
 if(directory&&core.length&&!briefUnit){
  const panel=make('div','reading-overview');
  panel.hidden=true;
  const summary=make('div','reading-overview-summary');
  const scope=atlasRole==='course'?'正課閱讀進度':'本單元閱讀進度';
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label',scope);
  const label=make('p','reading-overview-label',scope);
  const count=make('p','reading-overview-count');
  const meter=make('progress','reading-overview-meter');
  meter.setAttribute('aria-label',scope);
  meter.max=core.length;
  summary.append(label,count,meter);
  const action=a('#','','reading-overview-action');
  const actionLabel=make('span'),actionTitle=make('strong');
  action.append(actionLabel,actionTitle);
  panel.append(summary,action);
  const heading=roadmapUnit&&directory.querySelector('.unit-directory-heading, :scope > #article-directory');
  if(heading)heading.after(panel);
  else directory.before(panel);

  const resume=main.querySelector('[data-course-resume]');
  const finish=atlasRole==='unit'?unitActivity(unit):null;
  const finishUrl=finish&&new URL(finish.href,location.href);
  const inlineActivity=roadmapUnit&&finishUrl&&(
    (ownHref(finishUrl.pathname)&&finishUrl.hash==='#check'&&main.querySelector('.unit-diagnostic#check'))||
    [...main.querySelectorAll('.unit-diagnostic a[href],.sv-lab-entry,#unit-labs a[href]')].some(link=>link.href===finishUrl.href));
  const paint=seen=>{
   const {done,total,firstUnread}=readingState(core,seen);
   panel.hidden=done===0;
   meter.value=done;
   count.textContent='已讀 '+done+'／'+total+' 篇';
   const destination=firstUnread?{href:firstUnread[0],label:'第一篇未讀',title:firstUnread[1]}:inlineActivity?null:finish;
   if(!destination){action.hidden=true;return;}
   const {href,label,title}=destination;
   action.href=href;
   actionLabel.textContent=label;
   actionTitle.textContent=title;
   const resumePath=resume&&!resume.hidden?normalize(new URL(resume.href).pathname):null;
   action.hidden=Boolean(firstUnread&&resumePath===normalize(new URL(action.href).pathname));
  };
  progressViews.push(paint);
  if(resume&&'MutationObserver' in window)
   new MutationObserver(()=>paint(completedArticles())).observe(resume,{attributes:true,attributeFilter:['hidden','href']});
 }
}
if(path==='/principle-explorer-pages/materials/thermodynamics/check'){
  const source=new URLSearchParams(location.search).get('from');
  const second=courses.find(c=>c.id==='materials-thermodynamics')?.units.find(u=>u.href==='/principle-explorer-pages/materials/second-law/');
  const match=source?.match(/^second-law-([1-9]\d*)$/);
  const from=match&&second?.articles[Number(match[1])-1];
  if(from){const back=a(from[0],'返回剛才的課文：'+from[1],'ui-return');main.querySelector('h1')?.insertAdjacentElement('afterend',back);}
}
if(current){
  const next=make('nav','ui-next');next.setAttribute('aria-label','單元文章導覽');
  const row=make('div','ui-next-grid'),context=make('div','ui-next-context');
  // Optional units never replace the established core next/previous unit destinations.
  const required=coreUnits(course),unitIndex=required.indexOf(unit);
  const previousUnit=unit.optional?null:required[unitIndex-1],nextUnit=unit.optional?null:required[unitIndex+1];
  const nativeUnitNav=Boolean(unit.optional&&main?.querySelector('.probability-nav'));
  const previous=index>0?unit.articles[index-1]:previousUnit?[previousUnit.href,previousUnit.title]:null;
  const following=index<unit.articles.length-1?unit.articles[index+1]:nextUnit?[nextUnit.href,nextUnit.title]:null;
  function nextLink(item,label,cls){const link=a(item[0],'',cls);link.append(make('span','ui-action-label',label),make('strong','',item[1]));return link;}
  const finishActivity=!extension&&index===unit.articles.length-1?unitActivity(unit):null;
  const followingClass='ui-action '+(finishActivity?'ui-action-secondary':'ui-action-primary');
  if(finishActivity){
    const destination=activityHref(finishActivity,current);
    row.append(nextLink([destination,finishActivity.title],finishActivity.label,'ui-action ui-action-primary'));
    if(!finishActivity.href.includes('#')){
      for(const link of main.querySelectorAll('a[href]')){
        if(link.origin===location.origin&&link.pathname===finishActivity.href&&!link.search&&!link.hash)
          link.href=destination;
      }
    }
  }
  if(isHardwareCourse){
    if(following&&!ownHref(following[0])){
      const label=index<unit.articles.length-1||nextUnit?.href===nextUnit?.articles[0][0]?'下一篇':'下一單元';
      row.append(nextLink(following,label,followingClass));
    }
    if(!following&&course.id==='systemverilog')row.append(nextLink(['/principle-explorer-pages/uvm/#course-guide','UVM 驗證實務'],'接續課程',followingClass));
  }else if(!extension&&!nativeUnitNav&&following&&!ownHref(following[0])){
    row.append(nextLink(following,index<unit.articles.length-1?'下一篇':'下一單元',followingClass));
  }
  if((isHardwareCourse||!extension&&!nativeUnitNav)&&previous&&!ownHref(previous[0])){
    const previousArticle=index||isHardwareCourse&&previousUnit?.href===previousUnit?.articles[0][0];
    context.append(a(previous[0],(previousArticle?'上一篇 · ':'前一單元 · ')+previous[1],'ui-return'));
  }
  if(path==='/principle-explorer-pages/materials/selection/notch-crack')row.append(nextLink(['/principle-explorer-pages/materials/selection/check/','回顧前三案：伸長、間隙與熱彎曲'],'裝配檢查','ui-action ui-action-secondary'));
  if(path==='/principle-explorer-pages/materials/selection/notch-crack')context.append(a(unit.extensions[0][0],'綜合第三至六篇：四份試驗紀錄','ui-return'));
  if(path==='/principle-explorer-pages/materials/selection/four-records')context.append(a(unit.articles[6][0],'讀第七篇：'+unit.articles[6][1],'ui-return'));
  if(path==='/principle-explorer-pages/algorithms/bellman-ford')context.append(a(unit.extensions[0][0],'選讀練習：'+unit.extensions[0][1],'ui-return'));
  if(path==='/principle-explorer-pages/materials/selection/fatigue-cycles')context.append(a('/principle-explorer-pages/materials/selection/check/','回顧前三案：伸長、間隙與熱彎曲','ui-return'));
  if(extension&&unit.extensions.length>1){
    const opt=unit.extensions.indexOf(current);
    // These selections already give readers their neighboring links in the article.
    const nativeExtensionNav=unit.href==='/principle-explorer-pages/mathematics/units/counting/'&&main?.querySelector('.probability-nav');
    if(opt>0&&!nativeExtensionNav)row.append(nextLink(unit.extensions[opt-1],'上一篇選讀','ui-action ui-action-secondary'));
    if(opt>=0&&opt<unit.extensions.length-1&&!nativeExtensionNav)row.append(nextLink(unit.extensions[opt+1],'下一篇選讀','ui-action ui-action-secondary'));
  }
  if(!ownHref(unit.href)&&!nativeUnitNav){
    const back=a(unit.href+'#article-directory','回單元目錄','ui-return');
    back.setAttribute('aria-label','回單元目錄 · '+unit.title);
    context.append(back);
  }
  if(!ownHref(course.href)&&course.href!==unit.href){
    const back=a(course.href,'回課程','ui-return');
    back.setAttribute('aria-label','回課程 · '+course.title);
    context.append(back);
  }
  if(main?.classList.contains('thermo-page')){
    if(unit.href==='/principle-explorer-pages/materials/thermodynamics/'){
      if(!finishActivity)context.append(a('/principle-explorer-pages/materials/thermodynamics/check.html','第一定律：概念診斷與回讀','ui-return'));
    }else if(unit.href==='/principle-explorer-pages/materials/second-law/'){
      context.append(a('/principle-explorer-pages/materials/thermodynamics/check.html?from=second-law-'+(index+1),'回顧先備：第一定律','ui-return'));
    }
    const replacements=new Set([...row.querySelectorAll('a'),...context.querySelectorAll('a')].map(l=>new URL(l.href).pathname.replace(/index\.html$/,'')));
    for(const nav of main.querySelectorAll('.lesson-nav')){
      const links=[...nav.querySelectorAll('a[href]')];
      if(links.length&&links.every(l=>replacements.has(new URL(l.href).pathname.replace(/index\.html$/,''))))nav.hidden=true;
    }
    const first=main.firstElementChild;
    if(first?.matches('p')&&first.children.length===1&&first.firstElementChild?.matches('a[href="/principle-explorer-pages/courses/"]'))first.hidden=true;
  }
  const nextTask=main.querySelector('header[data-sv-next]')?.dataset.svNext;
  if(nextTask)row.querySelector('.ui-action-primary')?.append(make('span','sv-next-task',nextTask));
  if(row.childElementCount)next.append(row);
  if(context.childElementCount)next.append(context);
  const completion=make('div','article-completion'),mark=make('button','','標為已讀');
  const completionNotice=make('p','completion-notice');
  const completionSummary=make('div','completion-summary');
  const unitProgress=make('p','completion-scope');
  completionSummary.append(unitProgress,completionNotice);
  mark.type='button';

  completionNotice.setAttribute('role','status');
  const completedPath=normalize(current[0]);
  let stopAutomaticRead;
  progressViews.push(seen=>{
    const marked=seen.has(completedPath);
    const {done,total}=readingState(unit.articles,seen);
    mark.textContent=marked?'取消已讀':'標為已讀';
    mark.dataset.marked=String(marked);
    unitProgress.textContent='本單元已讀 '+done+'／'+total+' 篇'+(extension?' · 本篇為'+optionalLabel:'');
  });
  async function changeReadState(automatic){
    await window.readingSyncReady;
    const seen=completedArticles();
    if(automatic&&seen.has(completedPath))return;
    if(seen.has(completedPath))seen.delete(completedPath);
    else seen.add(completedPath);
    try{
      if(!window.readingSync?.setRead(completedPath,seen.has(completedPath)))
        localStorage.setItem(completedKey,JSON.stringify([...seen]));
      renderReadingState();
      const message=automatic?'已自動記錄為已讀。':'這一篇已標為已讀。';
      completionNotice.textContent=seen.has(completedPath)?message:'已取消這一篇的已讀標記。';
    }catch{completionNotice.textContent='此瀏覽器目前無法儲存閱讀進度。';}
  }
  mark.addEventListener('click',()=>{
    stopAutomaticRead?.();
    changeReadState(false);
  });
  completion.append(completionSummary,mark);
  const finish=make('footer','article-finish');
  finish.id='reading-next';
  finish.setAttribute('aria-label','已讀標記與接續閱讀');
  finish.append(completion);
  const recommendation=make('div','reading-lab-next');
  recommendation.hidden=true;
  recommendation.dataset.readingLabRecommendation='';
  const suggestion=a('#','','reading-lab-link');
  suggestion.append(make('span','','讀完本單元，接著做 Lab'),make('strong'));
  recommendation.append(suggestion);
  finish.append(recommendation);
  let recommendationRequest=0,duplicate,stopWatching;
  progressViews.push(seen=>{
    if(readingState(unit.articles,seen).firstUnread){
      recommendationRequest++;
      recommendation.hidden=true;
      stopWatching?.();
      if(duplicate)duplicate.hidden=false;
      return;
    }
    if(!recommendation.hidden)return;
    const request=++recommendationRequest;
    import('/principle-explorer-pages/courses/progress-labs.mjs').then(async module=>{
      const choice=await module.recommendLab(seen,{unit:unit.href});
      if(request!==recommendationRequest||!choice)return;
      const [href,title]=choice.lab;
      suggestion.href=hardwareLabs.some(lab=>lab.href===href)?activityHref({href},current):href;
      suggestion.querySelector('strong').textContent=title;
      duplicate=[...row.querySelectorAll('a[href]')].find(link=>link.pathname===href);
      if(duplicate)duplicate.hidden=true;
      recommendation.hidden=false;
      stopWatching=module.rememberWhenVisible(recommendation,href);
    }).catch(()=>{});
  });
  if(next.childElementCount)finish.append(next);
  document.body.append(finish);
  stopAutomaticRead=watchArticleEnd(completion,()=>changeReadState(true));
}

if(diagnostic&&unit?.extensions?.length){
  const next=make('nav','ui-next');next.setAttribute('aria-label',unit.extensionLabel?'練習後可接著讀':'診斷後的延伸選讀');
  const links=make('div','ui-next-context');
  for(const [href,title] of unit.extensions)links.append(a(href,optionalLabel+' · '+title,'ui-return'));
  if(path==='/principle-explorer-pages/materials/selection/check')links.append(a(unit.articles[6][0],'第七篇 · '+unit.articles[6][1],'ui-return'));
  next.append(links);document.body.append(next);
}

const outcomes={"資料探索與研究設計":"從分布圖與相關辨認資料結構，按抽樣和分派方式界定推論範圍。","不等變異、比例與多重推論":"按樣本結構建標準誤、區間與多重檢定，依可辨認效應規劃樣本。","因子模型與迴歸診斷":"定義交互作用與重複量測的誤差，再用殘差、槓桿和轉換檢查迴歸。","精確檢定與秩方法":"按設計條件化或重新分派，求列聯表、排序與多組差異的參考分布。","資料處理與無失真壓縮":"用資料處理不等式比較觀測的資訊量，推導固定長度壓縮的極限，並實作 Huffman、算術與 Lempel–Ziv 編碼。","可靠傳輸與通道極化":"證明低於容量的速率可使錯誤趨零，並用二元抹除通道追蹤逐次解碼與通道極化。","微分熵與高斯通道":"由密度與量化理解微分熵，推導實值高斯通道容量，並在平行子通道間分配功率。","率失真與來源通道分離":"從可接受的重建誤差求最低壓縮速率，再用通道容量判斷整條傳輸鏈是否能達到指定失真。","延伸 Hamming、完美碼與 Reed–Muller 碼":"用全域同位辨別單錯與雙錯，驗算 Golay 碼為何填滿漢明空間，並從多變數評值求出 Reed–Muller 碼的距離。","有限體與代數解碼":"在擴張有限體計算，透過多項式建造循環碼及 BCH 碼，並用線性方程定位及修正 Reed–Solomon 碼的未知錯位。","重量分布、碼界與 MDS 構造":"從對偶碼求碼重分布，依參數選用上下界，並從拉丁方或有限體評值辨認達到 Singleton 界的構造。","稀疏同位檢查與迭代解碼":"用 Tanner 圖逐步消去擦除，找出讓迭代解碼停止的變數集合，並檢查線性方程能否繼續還原。","矩陣冪與線性動態":"從矩陣冪看離散更新，再用矩陣指數解微分方程，處理缺少特徵向量的情形。","SVD 幾何、低秩近似與偽逆":"看懂矩陣如何旋轉伸縮，選擇應保留的方向，再用偽逆找出最短的最小平方解。","複數矩陣與傅立葉分析":"用複數內積建立酉基底，從 DFT、FFT 走到函數的正交投影。","矩陣模型與線性規劃":"從約束、平衡與座標各自建矩陣，判斷解、穩態、最優性或可逆性。","矩陣範數與直接求解":"衡量誤差放大，依結構選擇浮點消去、Cholesky 或正交 QR。","迭代求解與數值特徵值":"從誤差遞迴判斷收斂，再用共軛梯度、預條件及特徵值迭代。","共變異矩陣與資料降維":"用共變異矩陣量方向分散，以 SVD 做降維，再按量測共變異擬合。",'求和與成長估計':'用有限和理解等比級數，並用積分與求和換序估計調和和及階乘。','狀態機與正確性':'從轉移規則證明可達性、終止與正確性，再用延遲接受法分開證明終止、完整與穩定。','UVM 分析 FIFO 與消費完成':'區分發布、取出、核對完成，避免佇列清空時提前結束測試。','UVM Factory 與覆寫範圍':'選擇替換一個監看器或所有匹配的建立請求，分清直接建構不經 Factory。','UVM 主動與被動代理':'重用同一套監看，讓一個代理驅動，並避免交易帳重算同一個上升緣。','UVM 設定與介面綁定':'用明確的型別、元件路徑與欄位，設定同一份虛擬介面並排除錯誤。','最小 UVM 與測試收尾':'把最後一次輸入、輸出比對與沒有多送的收尾觀察分開。','介面與角色視角':'讓驅動與監看使用各自方向，綁到同一組真實訊號。','分工驗證與錯誤定位':'用同一份上升緣紀錄分別核對原計畫及 DUT 實收實交，辨認兩種錯。','Mailbox 與交易交接':'讓產生端和驅動端用一格信箱交接，分清出隊、硬體握手與物件快照。','求解順序與抽樣機率':'從同一組合法資料算出兩種抽法的機率，再區分計數與覆蓋。','約束式隨機刺激':'共同求解資料與等待拍數，遇到互斥條件就不送，再獨立核對交付。','交易物件與快照':'找出監看端共用物件造成的誤判，改成每筆新建或入帳快照。','功能覆蓋與補測':'從已通過的種子找出規格缺口，補一項定向測試並分開讀覆蓋。','可重播的隨機刺激':'用種子重播合法握手刺激，保留定向檢查與有限排空。','SVA 斷言與等待覆蓋':'以並行斷言驗證等待中資料持穩，另外作證等待情境確實出現。','停等下的緩衝與交易比對':'下游停等時不再寫死交付拍，按入口、出口握手驗證同拍進出。','Ready/Valid 握手與接收':'從上升緣辨認實際接收，檢查等待持穩、連續兩筆及重設。','固定延遲與到期佇列':'保留多筆待比對的來源、到期拍和值，讓早送、缺件與重設漏出有明確判定。','多拍資料流與 Scoreboard':'把輸出對回來源拍次，抓到早送、晚送與重設後不該出現的資料。','時序取樣與時脈區塊':'用同一筆同步重設，辨認緣前舊值與本緣非阻塞更新後的新值。','時序 DUT 的自動檢查':'把同步重設、寫入與保留變成五筆會自行比對的檢查。','可重用的運算與檢查':'把取值、核對與報錯放進同一個可重跑的三筆驗證。','型別、位元與資料組織':'分清一筆的位元寬度與陣列的筆數，再用兩次索引讀出指定資料。','從 Verilog 到 SystemVerilog 的 RTL 寫法':'用同一個選擇器與暫存器，學會三個新關鍵字而不改電路行為。','材料性質與選材':'拉長金屬再放手，怎麼判斷它能不能恢復？用量到的數據選擇適合承載的材料。','非晶、聚合物與液晶':'石英和石英玻璃成分相同，原子也排得一樣嗎？再用塑膠與液晶比較不同尺度下的排列。','原子擴散':'追蹤原子向左和向右的跳動。兩邊都有原子通過時，怎麼判斷哪一邊累積得比較多？','晶體缺陷與微結構':'金屬彎過之後，放手為什麼還會留下痕跡？從排列中的空位和錯位，追蹤材料受力後的變化。','原子與材料鍵結':'鑽石和石墨明明都是碳，為什麼一個能磨削硬物，一個能在紙上留下筆跡？從原子怎麼連在一起找答案。','遞迴關係與數學歸納':'從末步分類建立遞迴、驗證公式，再用生成函數連結配選、鋪排與初始條件。','熱機與第二定律':'從熱機循環與能量流推導效率，辨認能量守恆與第二定律的限制。','有限計數':'列清合法結果，以分支、雙射和等重數分組證明不重不漏。','函數與映射':'檢查配對是否碰撞或遺漏，推導合成、逆函數與集合原像。','關係與分類':'用等價關係說清分類，以偏序比較先後，分辨最小、極小與上下界。','Django 資料保存':'從記憶體走到 SQLite，再用表單驗證與新增流程，保護原資料並核對寫入結果。','手機與桌面排版':'解釋盒模型，讓導覽與卡片適應可用寬度。','操作與狀態':'由固定清單開始，學會記錄選擇、重複步驟與檢查讀者輸入。','網站如何取得資料':'先分清請求、回應與失敗，再學會等待和解析資料。','資料要留在哪裡':'分清畫面、瀏覽器保存與伺服器，完成能恢復、處理失敗與版本變更的草稿。','跨來源與安全邊界':'用兩個本機服務釐清來源、讀取權限與診斷，不關閉瀏覽器保護。','Python服務邏輯':'先把規則寫成可測試函式，建立輸入契約與路徑分派模型，再接真正HTTP。','本機HTTP服務':'把純函式接到本機網址，驗證路徑、查詢參數、方法與JSON回應。','Django 路由與模板':'建立獨立環境，追蹤網址如何進入函式，再把資料填入 HTML 模板並核對輸出。','第一個網站':'完成能獨立開啟、結構清楚的活動資訊頁。','晶體結構與對稱':'把同一組原子重複排開，試著平移、旋轉，比較前後哪些位置仍然重合。','能量與第一定律':'選定系統邊界，算清熱、功與內能變化。','邏輯與證明':'把直覺寫成有條件、有理由的數學推論。','集合':'用集合語言描述分類，逐元素驗證結論。','演算法正確性與效率':'寫清規格、證明方法正確，估算需要的工作量。','縮小問題與分治':'從二分搜尋到合併排序，把每一步連回正確性與成本。'};
outcomes['從貪婪選擇到動態規劃']='先找場次最多的排法，再改算總租金；最後在背包題加上容量，練習設計兩個維度的狀態。';
outcomes['網路流與最小割']='先看反向殘餘邊如何撤回流量，再用 BFS 和最小割核對最大流。';
outcomes['網路流、殘餘網路與增廣路']='三步看同一張圖如何把流值從 1 提高到 2。';
outcomes['二分圖最大匹配：把配對轉成最大流']='把每個人最多配一次寫成單位容量，用反向殘餘邊重排配對。';
outcomes['邊不相交路徑與單位容量最大流']='把每條邊設為容量 1，再從最大流的原邊抽出互不搶邊的路徑。';
outcomes['最大流最小割與 Edmonds–Karp']='用割求上界，沿 BFS 找增廣路，再用 Python 驗證。';
outcomes['圖搜尋與最短路徑']='先用 BFS 找最少段數，再用 Dijkstra 計算非負收費的最低價；遇到負邊時，換用 Bellman–Ford 逐輪算價、判斷負環。最後用 Johnson 算出任意兩點間的最短距離。';
outcomes['影像表示、遮罩與區域']='從灰階取得前景、判斷像素如何連成一塊，再比較物件占幾格和外接框有多大。';
outcomes['機率入門']='用條件機率、期望與變異數判讀配對和相關，再分析得到新資訊後的平均及超時機率。';
outcomes['圖論入門：圖的結構與連通']='從步道與排程認識連通、生成樹和奇迴路，再用面數和邊數判斷哪些網路一定會交叉。';
outcomes['同時滿足幾個餘數條件']='先用時間線與逐條合併求出整列解，再看何時能用固定權重直接重建。';
outcomes['能量與第一定律']='劃定系統邊界，分清熱、功和內能，練習列能量收支。';
outcomes['熱機與第二定律']='從熱機和熵出發，理解自由能、平衡與熔點的變化。';
outcomes['整除與最大公因數']='從整除、回代走到模逆元，判斷指定餘數能否達到，並找齊所有解。';
outcomes["數值、位寬與四態"]="看懂位寬、有號解讀和四態比較，能預測延伸與截斷結果。";
outcomes["程序區塊與有限狀態機"]="從狀態圖拆出狀態暫存器、轉移和輸出，再用波形核對。";
outcomes["驗證資料容器"]="按位置、順序或 ID 取用資料，選擇動態陣列、佇列或關聯陣列。";
outcomes["類別與物件參照"]="分辨共用 handle 與獨立物件，預測虛擬方法會執行哪一版。";
outcomes["並行程序與同步"]="從模擬時間看懂誰先完成、父程序何時繼續，以及何時可以結束。";
outcomes["模組階層與參數"]="從定義建立兩個不同位寬的實例，看懂參數、連接埠、階層路徑。";
outcomes["斷言基礎"]="先區別立即檢查與時脈取樣，再找出跨拍斷言的檢查義務。";
outcomes["功能覆蓋語言基礎"]="從取樣與 bins 找出遺漏的交叉情境，手算後用模擬核對。";
outcomes["RTL 運算式"]="手算進位與有號比較，再用遮罩與歸約核對。";
outcomes["自訂型別與列舉"]="把指令編碼寫成具名值，再決定未定義的輸入該怎麼處理。";
outcomes["打包結構與聯集"]="由具名欄位算出位元位置，再對照同一個字的兩種讀法。";
outcomes["套件與名稱範圍"]="讓 RTL 和測試台引用同一個型別，掌握名稱與編譯順序。";
outcomes["分支唯一性與優先順序"]="用零命中與多重命中核對分支假設。";
outcomes["測試台結構與接線"]="接好 DUT 與測試程式，驗出未啟用卻更新的計數器。";
outcomes["加權隨機與循環抽樣"]="手算兩種權重的比例，驗證循環抽樣是否輪內重複。";
outcomes["事件通知與資源互斥"]="用事件喚醒執行緒，以號誌限制共用資源。";
outcomes["斷言取樣與歷史值"]="用拍次表讀出上一拍的輸入，分清最低位與整組資料的變化。";
outcomes["SVA 回覆時限"]="從規格算出回覆期限，測出太早或缺少回覆的情況。";
outcomes["模擬時間與波形"]="用時間精度手算延遲，再從波形核對上升緣與脈波。";
outcomes["名稱範圍與變數存續期"]="追蹤重疊呼叫的暫存值，分清 static 與 automatic。";
outcomes["狀態機編碼與檢查"]="比較二進位與 one-hot，分別檢查輸出與狀態編碼。";
outcomes["組合邏輯與優先判斷"]="從四種請求組合寫出優先判斷，辨認少寫預設值的後果。";
outcomes["時序邏輯與賦值"]="用兩級暫存器對照阻塞與非阻塞賦值的取樣結果。";
outcomes["讀懂第一個設計"]="看懂訊號從哪裡來、哪裡存值，以及如何從波形核對。";
outcomes["用 SystemVerilog 寫 RTL"]="從數值和資料型別開始，推導組合、時序與狀態機，最後選出能抓錯的測試。";
outcomes["驗證跨拍的資料流"]="依規格追蹤多筆資料，再用比對、斷言與覆蓋找出缺口。";
outcomes["組成可重用的測試台"]="以物件保存交易，協調並行程序，讓產生、驅動、監看與比對各自負責一件事。";
// A course already expanded on this page is a heading, not a self-link.
function appendHubCourseTitle(title,c){
  if(normalize(c.href)===path&&c.href.split('#')[1]===c.id){title.textContent=c.title;return;}
  title.append(a(c.href,c.title,'hub-course-link'));
}
if(hub){const progress=[];document.body.classList.add('course-overview');for(const domain of domains){const sec=document.createElement('section');sec.className='hub-track ui-anchor';sec.id=domainId(domain);const h=document.createElement('h2');h.textContent=domain;sec.append(h);
const peers=courses.filter(c=>c.domain===domain);
for(const c of peers){const wrap=document.createElement('section');wrap.id=c.id;wrap.className='hub-course';if(normalize(c.href)===path&&c.href.endsWith('#'+c.id))wrap.tabIndex=-1;
  const introduction=make('div','course-listing-main');
  const title=make('h3');appendHubCourseTitle(title,c);introduction.append(title);
  if(c.openingQuestion)introduction.append(make('p','course-question',c.openingQuestion));
  wrap.append(introduction);
  const articles=courseArticles(c);
  const counts=window.CourseDirectory.courseCounts(c);
  const meta=make('p','course-card-meta'),count=make('span','',window.CourseDirectory.courseArticleCountLabel(counts)),read=make('span','course-card-progress');
  count.dataset.courseArticleCount=counts.articles;
  read.hidden=true;
  meta.append(count,read);
  wrap.append(meta);
  progress.push({read,articles});
  wrap.insertAdjacentHTML('beforeend',window.CourseDirectory.directoryList('units',window.CourseDirectory.unitRows(c,outcomes,window.CourseReadingTimes)));
  sec.append(wrap);}const planned={材料科學:['材料相平衡','材料動力學與相變','材料力學行為','材料表徵'],數學:['矩陣理論','數值方法','分析導論','複變函數']}[domain];if(planned){const note=document.createElement('p');note.className='hub-note';note.textContent=planned.join('、');sec.append(note);}hub.append(sec);}
 const total=main.querySelector('[data-completed-total]');
 const paintProgress=()=>{
   const seen=completedArticles();
   if(total){
     const completed=[...allArticles].filter(path=>seen.has(path)).length;
     total.textContent='已讀 '+completed+'／'+allArticles.size+' 篇。';
     total.hidden=false;
   }
   for(const {read,articles} of progress){
     const done=[...articles].filter(path=>seen.has(path)).length;
     read.hidden=done===0;
     read.textContent=done?'已讀 '+done+'／'+articles.size+' 篇':'';
   }
 };
 paintProgress();
 refreshOnStorage(completedKey,paintProgress);
}
if(progressViews.length){
 renderReadingState();
 refreshOnStorage(completedKey,renderReadingState);
}
})();
