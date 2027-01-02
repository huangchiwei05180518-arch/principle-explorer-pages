# 主站搜尋索引：重建結果與現有索引的差異

由 `node tools/build-main-index.mjs --out <資料夾>` 產生，不要手改。

重建 900 列，現有 900 列；826 列完全相同，74 列有差異，共 230 筆。

| 類別 | 筆數 | 頁數 | 說明 |
|---|--:|--:|---|
| 人工段落詞：頁面沒有這串字 | 66 | 23 | 刻意另寫的教學用語，當搜尋詞指到某個小節。頁面整頁都找不到這串字。 |
| 人工段落詞：頁面別處有這串字 | 41 | 18 | 同樣是另加的搜尋詞，字面在頁面出現過，但不是那個小節的標題。 |
| 人工補充別名 | 4 | 4 | 頁面的 data-search-alias 沒有這些詞，只寫在索引。 |
| 人工先備說明 | 21 | 21 | 索引手寫了先備條件，並取代自動產生的「建議先讀／可先回顧」。頁面沒有可讀取的標記。 |
| 人工位置名稱 | 12 | 12 | 索引的位置文字和課程資料的單元名稱不同，同一列的 path 仍是課程資料的名稱。 |
| 跨單元 Lab | 1 | 1 | 這個 Lab 橫跨多個單元。Lab 清單只記一個單元，其餘是索引手寫。 |
| 人工起點說明 | 1 | 1 | Lab 的開始說明是手寫的，清單裡沒有。 |
| 索引漏收小節 | 73 | 19 | 頁面有錨點、也符合收錄規則的小節，現有索引沒有。這類是索引落後，不是刻意不同。 |
| 頁面已改、索引沒跟上 | 11 | 4 | 標題、小節文字、錨點或教學用語和頁面不一致。 |
| 列數不同 | 0 | 0 | 只有一邊有這一列。 |
| 列順序不同 | 0 | 0 | 兩邊都有這幾列，但排列順序和重建結果不一致。 |
| 未分類 | 0 | 0 | 不屬於以上任何一類，要先查清楚。 |

## 人工段落詞：頁面沒有這串字（66）

| 頁面 | 欄位 | 現有索引 | 重建 |
|---|---|---|---|
| algorithms/bellman-ford/ | #round | Bellman–Ford：同步更新與逐輪成本 | 新的一輪，只能用上一輪的報價 |
| algorithms/bellman-ford/ | #round | Bellman-Ford：同步更新與逐輪成本 | 新的一輪，只能用上一輪的報價 |
| algorithms/bellman-ford/ | #round | Bellman Ford：同步更新與逐輪成本 | 新的一輪，只能用上一輪的報價 |
| algorithms/bellman-ford/ | #cycles | 可達負環與不可達負環 | 有負環，不代表每一站都沒有最低價 |
| algorithms/bfs-shortest-path/ | #trace | 廣度優先搜尋 BFS：排隊走訪與最少段數 | 沿著隊伍走一次，不要跟著一條岔路衝到底 |
| algorithms/dijkstra-shortest-path/ | #relax | Dijkstra：非負權重與最低總費用 | Dijkstra 演算法的暫定距離、鬆弛與定案 |
| algorithms/divide/ | #lesson1 | 二分搜尋 binary search：找下界 lower bound | 第一節：不是找任意一個，而是找界線 |
| algorithms/shortest-path-method-check/ | #tickets | 最短路徑選法 | 先選能作保的規則，再看它叫什麼 |
| algorithms/shortest-path-method-check/ | #tickets | 最短路徑方法比較 | 先選能作保的規則，再看它叫什麼 |
| algorithms/shortest-path-method-check/ | #tickets | 最短路徑選演算法 | 先選能作保的規則，再看它叫什麼 |
| algorithms/shortest-path-method-check/ | #tickets | 最短路徑方法選擇 | 先選能作保的規則，再看它叫什麼 |
| algorithms/shortest-path-method-check/ | #meaning | 有限最低值、不可達與無下界 | 方法選完了，回報的答案是哪一種？ |
| algorithms/shortest-path-method-check/ | #meaning | 最短路徑結果判讀 | 方法選完了，回報的答案是哪一種？ |
| algorithms/weighted-interval-scheduling/ | #two-cases | 加權區間排程：動態規劃 | 不是先猜要不要接，而是把兩個候選都算出來 |
| algorithms/zero-one-knapsack/ | #state | 0/1 背包：容量與動態規劃狀態 | 一個小問題要用兩個數字才說得清 |
| computer-vision/pixel-connectivity/ | #sampling-bridge | 像素與灰階門檻 | 灰階門檻：同一格為什麼會從背景變成前景？ |
| computer-vision/pixel-connectivity/ | #observe | 連通元件與像素連通性 | 四鄰域與八鄰域：只碰到角，算連在一起嗎？ |
| materials/crystal-basics/ | #cube-share-workbench | 體心立方 BCC | — |
| materials/crystal-basics/ | #cube-share-workbench | 面心立方 FCC | — |
| materials/crystal-basics/ | #cube-share-workbench | 簡單立方 SC | — |
| materials/crystal-basics/ | #unitBasis | 晶格 lattice | 晶格、基底與晶胞的定義 |
| materials/crystal-basics/ | #unitBasis | 基底 basis | 晶格、基底與晶胞的定義 |
| materials/crystal-basics/ | #unitBasis | 晶胞 unit cell | 晶格、基底與晶胞的定義 |
| materials/selection/creep-relaxation.html | #predict | 固定拉力與固定標距 | 如果只能選一個儀器，你要看尺，還是看拉力計？ |
| materials/selection/creep-relaxation.html | #practice | 卡扣驗收 | 換你判斷：這張試驗單能驗收卡扣嗎？ |
| materials/selection/creep-relaxation.html | #practice | 固定標距試驗 | 換你判斷：這張試驗單能驗收卡扣嗎？ |
| materials/selection/fatigue-cycles.html | #cycle | 循環應力、應力振幅與平均應力 | 同樣拉著不放，鬆緊的幅度可以不同 |
| materials/selection/fatigue-cycles.html | #crack | 疲勞裂紋 | 刻線回到原位，不表示裂紋也消失了 |
| materials/selection/fatigue-cycles.html | #stress-life | S–N 曲線：疲勞壽命與 run-out | 用許多支試片，換一張壽命圖 |
| materials/selection/fatigue-cycles.html | #stress-life | S-N 曲線 | 用許多支試片，換一張壽命圖 |
| materials/selection/fatigue-cycles.html | #stress-life | 疲勞壽命 | 用許多支試片，換一張壽命圖 |
| materials/selection/fatigue-cycles.html | #stress-life | S-N曲線 | 用許多支試片，換一張壽命圖 |
| materials/selection/fatigue-cycles.html | #practice | 對數讀圖 | 換你讀：振幅相同的兩張試驗單 |
| materials/selection/four-records.html | #unload | 卸載紀錄：降伏與永久應變 | 紀錄一：兩條線在同一點相遇，放手後呢？ |
| materials/selection/four-records.html | #work | 拉伸功：從曲線面積比較拉伸韌性 | 紀錄二：把橫軸拉遠，一直看到斷裂 |
| materials/selection/four-records.html | #cycles | 疲勞中位數與停測 | 紀錄三：不再一直拉長，改成一鬆一緊 |
| materials/selection/four-records.html | #precrack | 預裂試片的斷裂韌性 | 紀錄四：這次，載重前就已經有裂紋 |
| materials/selection/four-records.html | #transfer | 證據不足：改變平均應力或圓底缺口 | 換了兩個條件，你會在哪裡停筆？ |
| materials/selection/notch-crack.html | #holes | 應力集中：橢圓孔與名目應力 | 先找孔的左右端，再看那裡有多尖 |
| materials/selection/notch-crack.html | #two-tests | 拉伸韌性與斷裂韌性的比較 | 同樣寫「韌性」，報告回答的是哪個問題？ |
| materials/selection/notch-crack.html | #two-tests | 平面應變、K_I 與 K_Ic | 同樣寫「韌性」，報告回答的是哪個問題？ |
| materials/selection/notch-crack.html | #two-tests | KI 與 KIc | 同樣寫「韌性」，報告回答的是哪個問題？ |
| materials/selection/notch-crack.html | #practice | 異單位比較 | 換你選報告：為什麼兩份排名可以相反？ |
| materials/selection/notch-crack.html | #practice | 疲勞壽命不能由 K_Ic 得到 | 換你選報告：為什麼兩份排名可以相反？ |
| materials/selection/stiffness-yield.html | #unload | 卸載線、降伏強度與永久應變 | 放手之後：跟著卸載線回到橫軸 |
| materials/selection/tensile-toughness.html | #area | 拉伸韌性：應力–應變曲線下面積 | 為什麼能量藏在曲線下面，而不是藏在峰頂？ |
| mathematics/conditional-probability/ | #formula | conditional probability | 已知什麼，就從哪裡算 |
| mathematics/conditional-probability/ | #formula | 已知事件與條件份額 | 已知什麼，就從哪裡算 |
| mathematics/conditional-probability/ | #zero | 條件機率的零分母 | — |
| mathematics/conditional-probability/ | #zero | 零機率條件 | — |
| mathematics/conditional-probability/ | #transfer | 反向條件與同時事件 | 自查：交集為零，還是分母為零？ |
| mathematics/finite-probability/ | #rule | 有限機率：等可能與樣本空間 | 有限樣本空間：事件的機率是各結果的機率之和 |
| mathematics/graph-trees/ | #tree | 生成樹 spanning tree | 留下的骨架，什麼時候叫樹？ |
| mathematics/independent-events/ | #rule | independent events | 獨立：交集機率等於兩個機率的乘積 |
| mathematics/number-theory/crt-readback/ | #count | 廣義中國剩餘定理：不互質的模數 | 核心概念：兩個餘數何時相容？ |
| mathematics/number-theory/order/ | #order | 乘法階：第一次回到 1 的步數 | 乘法階的定義與存在性 |
| mathematics/number-theory/totient/ | #totient | 歐拉函數：φ 與可逆餘數的個數 | 歐拉函數與通用計數 |
| mathematics/number-theory/totient/ | #totient | Euler totient function | 歐拉函數與通用計數 |
| mathematics/number-theory/totient/ | #totient | Euler phi | 歐拉函數與通用計數 |
| mathematics/number-theory/totient/ | #proof | 歐拉定理：合數模數與指數縮減 | 證明歐拉定理 |
| mathematics/number-theory/totient/ | #proof | Euler theorem | 證明歐拉定理 |
| mathematics/number-theory/totient/ | #proof | Euler’s theorem | 證明歐拉定理 |
| mathematics/number-theory/totient/ | #proof | Euler's theorem | 證明歐拉定理 |
| mathematics/number-theory/totient/ | #reduce | 歐拉降冪：縮短指數 | 縮短指數時，兩次除法的除數不同 |
| mathematics/random-variables/ | #distribution | random variables | 從原始結果算出機率分布 |
| mathematics/random-variables/ | #practice | 兩個隨機變數的較長值 | 自查：仍用同一次兩擲 |

## 人工段落詞：頁面別處有這串字（41）

| 頁面 | 欄位 | 現有索引 | 重建 |
|---|---|---|---|
| algorithms/bellman-ford/ | #cycles | 負環 | 有負環，不代表每一站都沒有最低價 |
| computer-vision/pixel-connectivity/ | #sampling-bridge | 灰階門檻 | 灰階門檻：同一格為什麼會從背景變成前景？ |
| computer-vision/pixel-connectivity/ | #observe | 四鄰域與八鄰域 | 四鄰域與八鄰域：只碰到角，算連在一起嗎？ |
| computer-vision/pixel-connectivity/ | #observe | 像素連通性 | 四鄰域與八鄰域：只碰到角，算連在一起嗎？ |
| computer-vision/region-measurement/ | #compare-measures | 區域面積與外接框面積 | — |
| materials/crystal-basics/ | #cube-share-workbench | BCC | — |
| materials/crystal-basics/ | #cube-share-workbench | FCC | — |
| materials/crystal-basics/ | #cube-share-workbench | SC | — |
| materials/diffusion/jumps.html | #gradient | 費克第一定律 | 原子沒有選邊，哪來偏向一側的淨輸送？ |
| materials/orthogonal-plane-spacing/ | #derive | 直角晶胞的晶面間距 | 法向不只給方向，它的長度也能給面間距 |
| materials/selection/creep-relaxation.html | #predict | 潛變 | 如果只能選一個儀器，你要看尺，還是看拉力計？ |
| materials/selection/creep-relaxation.html | #predict | 蠕變 | 如果只能選一個儀器，你要看尺，還是看拉力計？ |
| materials/selection/creep-relaxation.html | #predict | 應力鬆弛 | 如果只能選一個儀器，你要看尺，還是看拉力計？ |
| materials/selection/creep-relaxation.html | #predict | creep | 如果只能選一個儀器，你要看尺，還是看拉力計？ |
| materials/selection/creep-relaxation.html | #predict | stress relaxation | 如果只能選一個儀器，你要看尺，還是看拉力計？ |
| materials/selection/fatigue-cycles.html | #cycle | 疲勞 | 同樣拉著不放，鬆緊的幅度可以不同 |
| materials/selection/fatigue-cycles.html | #stress-life | S–N曲線 | 用許多支試片，換一張壽命圖 |
| materials/selection/fatigue-cycles.html | #limits | 疲勞限 | 拿回機器旁，還少了哪些證據？ |
| materials/selection/notch-crack.html | #holes | 圓孔 | 先找孔的左右端，再看那裡有多尖 |
| materials/selection/notch-crack.html | #tip | 缺口 | 圓底缺口和裂紋不是同一種尖端 |
| materials/selection/notch-crack.html | #tip | 裂紋尖端 | 圓底缺口和裂紋不是同一種尖端 |
| materials/selection/notch-crack.html | #two-tests | 斷裂韌性 | 同樣寫「韌性」，報告回答的是哪個問題？ |
| materials/selection/stiffness-yield.html | #unload | 永久應變 | 放手之後：跟著卸載線回到橫軸 |
| mathematics/conditional-probability/ | #formula | 條件機率 | 已知什麼，就從哪裡算 |
| mathematics/finite-probability/ | #rule | 有利結果數 | 有限樣本空間：事件的機率是各結果的機率之和 |
| mathematics/finite-probability/ | #rule | 等可能 | 有限樣本空間：事件的機率是各結果的機率之和 |
| mathematics/finite-probability/ | #rule | 樣本空間 | 有限樣本空間：事件的機率是各結果的機率之和 |
| mathematics/functions/ | #types | 單射 | 3｜兩種不同的缺口：撞在一起，或沒被碰到 |
| mathematics/functions/ | #types | 滿射 | 3｜兩種不同的缺口：撞在一起，或沒被碰到 |
| mathematics/functions/ | #types | 雙射 | 3｜兩種不同的缺口：撞在一起，或沒被碰到 |
| mathematics/graph-trees/ | #tree | 生成樹 | 留下的骨架，什麼時候叫樹？ |
| mathematics/graph-trees/ | #tree | spanning tree | 留下的骨架，什麼時候叫樹？ |
| mathematics/independent-events/ | #rule | 獨立事件 | 獨立：交集機率等於兩個機率的乘積 |
| mathematics/independent-events/ | #rule | 事件獨立 | 獨立：交集機率等於兩個機率的乘積 |
| mathematics/independent-events/ | #practice | 互斥與獨立 | 自查：換一個事件，判準是否還成立？ |
| mathematics/number-theory/fermat/ | #proof | 費馬小定理 | 為何所有非零餘數都會重排？ |
| mathematics/number-theory/powers/ | #readback | 模冪與重複平方法 | 下次遇到更大的指數 |
| mathematics/number-theory/powers/ | #readback | 重複平方法 | 下次遇到更大的指數 |
| mathematics/random-variables/ | #distribution | 隨機變數 | 從原始結果算出機率分布 |
| mathematics/random-variables/ | #distribution | 離散機率分布 | 從原始結果算出機率分布 |
| mathematics/random-variables/ | #distribution | 同分布 | 從原始結果算出機率分布 |

## 人工補充別名（4）

| 頁面 | 欄位 | 現有索引 | 重建 |
|---|---|---|---|
| algorithms/divide/ | 別名 | 排序 |  |
| computer-vision/pixel-connectivity/ | 別名 | connected component、connected components、pixel connectivity |  |
| materials/primitive/ | 別名 | primitive cell、Wigner–Seitz cell |  |
| mathematics/number-theory/crt/ | 別名 | CRT、中國剩餘定理、Chinese remainder theorem |  |

## 人工先備說明（21）

| 頁面 | 欄位 | 現有索引 | 重建 |
|---|---|---|---|
| algorithms/correctness/ | 先備 | 能讀變數、條件和迴圈。 | 本課程第一單元，可從這裡開始 |
| computer-vision/image-regions/ | 先備 | 先會辨認方格的欄與列。 | 本課程第一單元，可從這裡開始 |
| computer-vision/pixel-connectivity/ | 先備 | 看得懂方格的欄與列即可。 | 本課程第一單元，可從這裡開始 |
| materials/crystal-basics/ | 先備 | 能看二維座標，會做加法與平均。 | 本課程第一單元，可從這裡開始 |
| materials/primitive/ | 先備 | 先分清晶格、晶胞、基底與分率座標。 | 建議先讀〈直角晶胞的晶面間距〉 |
| mathematics/modern-cryptography/elliptic-curve-point-addition/ | 先備 | 先讀有限域上的模逆元及群的單位元。 | 建議先讀〈選擇密文安全（IND-CCA）與 RSA-OAEP〉 |
| mathematics/modern-cryptography/hash-and-sign-unforgeability/ | 先備 | 先讀簽章介面與雜湊碰撞。 | 建議先讀〈Schnorr 簽章的驗證等式：如何只用公鑰檢查回應〉 |
| mathematics/modern-cryptography/rsa-trapdoor-permutation-correctness/ | 先備 | 先讀模逆元、費馬小定理與中國剩餘定理。 | 建議先讀〈公鑰加密的語意安全：挑戰密文能分出哪個訊息嗎？〉 |
| mathematics/number-theory/crt-fold/ | 先備 | 先讀本單元兩個條件的中國剩餘定理。 | 建議先讀〈中國剩餘定理與聯立同餘〉 |
| mathematics/number-theory/crt-weights/ | 先備 | 先熟悉模逆元和逐條合併餘數條件。 | 建議先讀〈多個同餘條件的逐步合併〉 |
| mathematics/number-theory/crt/ | 先備 | 先熟悉餘數、同餘與最大公因數。 | 可先回顧〈整除與最大公因數〉 |
| mathematics/number-theory/finite-groups-and-element-order/ | 先備 | 認得同餘類、模逆元與模乘法階；不須先讀歐拉定理。 | 建議先讀〈算術基本定理與唯一分解〉 |
| mathematics/number-theory/sums-of-two-squares/ | 先備 | 能做同餘與質因數分解，認得 −1 補充律；平行四邊形與格點折回在篇內說明。 | 建議先讀〈−1 與 2 的補充律〉 |
| mathematics/units/simultaneous/ | 先備 | 先熟悉餘數、同餘和最大公因數。 | 可先回顧〈整除與最大公因數〉 |
| systemverilog/lessons/functional-coverage/ | 先備 | 具備基本數位邏輯即可，案例的緩衝器規則在篇內說明。 | 建議先讀〈SVA 斷言與時序規格〉 |
| systemverilog/lessons/packet-environment/ | 先備 | 認得時脈上升緣及基本類別宣告。封包重組與待交紀錄在篇內說明。 | 建議先讀〈多埠監看與封包比對〉 |
| systemverilog/lessons/packet-model/ | 先備 | 認得位元欄位與基本類別宣告。封包格式和求解條件在篇內說明。 | 可先回顧〈組成可重用的測試台〉 |
| systemverilog/lessons/packet-routing/ | 先備 | 認得時脈上升緣。首部欄位及交接規則在篇內說明。 | 建議先讀〈封包、約束繼承與快照〉 |
| systemverilog/lessons/packet-scoreboard/ | 先備 | 認得基本類別宣告。封包格式及取樣規則在篇內說明。 | 建議先讀〈封包交換器與停等〉 |
| systemverilog/units/packet-switch/ | 先備 | 認得時脈上升緣、位元欄位與基本類別宣告。 | 可先回顧〈組成可重用的測試台〉 |
| web-programming/first-site/ | 先備 | 能建立、編輯與開啟一般文字檔。 | 本課程第一單元，可從這裡開始 |

## 人工位置名稱（12）

| 頁面 | 欄位 | 現有索引 | 重建 |
|---|---|---|---|
| algorithms/interval-scheduling/ | 位置 | 資工 / 演算法 / 貪婪選擇與交換論證 | 資工 / 演算法 / 從貪婪選擇到動態規劃 |
| algorithms/weighted-interval-scheduling/ | 位置 | 資工 / 演算法 / 貪婪選擇與交換論證 | 資工 / 演算法 / 從貪婪選擇到動態規劃 |
| mathematics/conditional-expectation/ | 位置 | 數學 / 離散數學 / 機率入門（有限計數後的選修單元） | 數學 / 離散數學 / 機率入門 |
| mathematics/conditional-probability/ | 位置 | 數學 / 離散數學 / 機率入門（有限計數後的選修單元） | 數學 / 離散數學 / 機率入門 |
| mathematics/correlation/ | 位置 | 數學 / 離散數學 / 機率入門（有限計數後的選修單元） | 數學 / 離散數學 / 機率入門 |
| mathematics/covariance/ | 位置 | 數學 / 離散數學 / 機率入門（有限計數後的選修單元） | 數學 / 離散數學 / 機率入門 |
| mathematics/expectation/ | 位置 | 數學 / 離散數學 / 機率入門（有限計數後的選修單元） | 數學 / 離散數學 / 機率入門 |
| mathematics/finite-probability/ | 位置 | 數學 / 離散數學 / 機率入門（有限計數後的選修單元） | 數學 / 離散數學 / 機率入門 |
| mathematics/independent-events/ | 位置 | 數學 / 離散數學 / 機率入門（有限計數後的選修單元） | 數學 / 離散數學 / 機率入門 |
| mathematics/random-variables/ | 位置 | 數學 / 離散數學 / 機率入門（有限計數後的選修單元） | 數學 / 離散數學 / 機率入門 |
| mathematics/tail-probability/ | 位置 | 數學 / 離散數學 / 機率入門（有限計數後的選修單元） | 數學 / 離散數學 / 機率入門 |
| mathematics/variance/ | 位置 | 數學 / 離散數學 / 機率入門（有限計數後的選修單元） | 數學 / 離散數學 / 機率入門 |

## 跨單元 Lab（1）

| 頁面 | 欄位 | 現有索引 | 重建 |
|---|---|---|---|
| uvm/capstone/ | 單元、位置 | 5 個單元、資工 / UVM 驗證實務 / 最小 UVM 與測試收尾 / UVM 設定與介面綁定 / UVM 主動與被動代理 / UVM Factory 與覆寫範圍 / UVM 分析 FIFO 與消費完成 | 1 個單元、資工 / UVM 驗證實務 / UVM 分析 FIFO 與消費完成 |

## 人工起點說明（1）

| 頁面 | 欄位 | 現有索引 | 重建 |
|---|---|---|---|
| materials/phase-stability/regular-solution-lab/ | 起點 | 可直接開始，頁內提供切換溫度和讀圖的步驟 | 可直接開始 |

## 索引漏收小節（73）

| 頁面 | 欄位 | 現有索引 | 重建 |
|---|---|---|---|
| algorithms/bellman-ford/ | #negative-cycle-from-witness | — | Bellman–Ford：從下降的報價找出負環 |
| algorithms/dijkstra-shortest-path/ | #zero-weight-cycle-order | — | 距離由近到遠，為什麼還不一定是拓樸順序？ |
| algorithms/dijkstra-shortest-path/ | #dijkstra-queue-costs | — | Dijkstra 的時間成本：掃陣列，還是用最小堆？ |
| algorithms/minimum-spanning-tree/ | #mst-safe-edge-contraction | — | 最小生成樹的安全邊收縮：先接好一條邊，再解小一點的圖 |
| algorithms/network-flow/ | #split-antiparallel-edge | — | 雙向原邊：用中繼點拆開 |
| digital-integrated-circuits/domino-cascade/ | #modl-shared-carry | — | 同一條進位網路，可以讀出四個輸出嗎？ |
| digital-integrated-circuits/inverter-delay/ | #what-is-delay | — | 主線一｜延遲怎麼定義？ |
| digital-integrated-circuits/inverter-delay/ | #recompute | — | 加深一｜這些延遲可以自己重算嗎？ |
| digital-integrated-circuits/inverter-delay/ | #threshold-vs-vm | — | 加深二｜0.9 V 門檻和切換點 VM 是同一件事嗎？ |
| digital-integrated-circuits/inverter-trip-point-sizing/ | #derive-vm | — | 主線二｜把 VM 解出來，並確認式子何時能用 |
| digital-integrated-circuits/inverter-trip-point-sizing/ | #sizing-self-check | — | 自我檢查 |
| digital-integrated-circuits/inverter-trip-point-sizing/ | #low-vdd-check | — | 自我檢查｜電源降低時還能套式子嗎？ |
| digital-integrated-circuits/inverter-trip-point-sizing/ | #sim-method | — | 加深｜模擬怎麼做，和手算有什麼不同？ |
| digital-integrated-circuits/inverter-trip-point-sizing/ | #references | — | 教材對照與延伸閱讀 |
| digital-integrated-circuits/mosfet-current-regions/ | #main-self-check | — | 自我檢查 |
| digital-integrated-circuits/mosfet-current-regions/ | #region-boundary | — | 加深一｜為什麼兩條公式剛好在 VDS＝Vov 接上？ |
| digital-integrated-circuits/mosfet-current-regions/ | #clm-self-check | — | 自查｜飽和區裡的電流差多少？ |
| digital-integrated-circuits/mosfet-current-regions/ | #references | — | 教材對照與延伸閱讀 |
| digital-integrated-circuits/overview/ | #one-addition | — | 主線一｜先把問題縮小成一筆加法 |
| digital-integrated-circuits/overview/ | #references | — | 教材對照與延伸閱讀 |
| digital-integrated-circuits/transmission-gate-mux/ | #bidirectional-transmission-gate | — | 同一顆傳輸閘可以往哪邊傳？ |
| digital-integrated-circuits/transmission-gate-mux/ | #inverting-mux-fig49 | — | 講義圖 9.49：反相多工器的兩種畫法 |
| digital-integrated-circuits/transmission-gate-mux/ | #mux-layout-fig950 | — | 圖 9.50：版圖上哪兩條線把中間節點接在一起？ |
| digital-integrated-circuits/transmission-gate-mux/ | #four-pole-tg-nmos | — | 四選一多工器：兩段開關都打開，資料才過得去 |
| digital-integrated-circuits/transmission-gate-mux/ | #and-or-hierarchical-selector-p18 | — | 用 AND-OR 與階層接線做多工器 |
| digital-integrated-circuits/transmission-gate-mux/ | #pass-transistor-function-p18 | — | 用傳輸電晶體實作布林函數 |
| digital-integrated-circuits/transmission-gate-mux/ | #complementary-pass-transistor-p19 | — | 互補式傳輸電晶體邏輯（CPL） |
| digital-integrated-circuits/transmission-gate-mux/ | #cpl-fig3a-and-or | — | CPL 邏輯模組：AND／NAND 與 OR／NOR |
| digital-integrated-circuits/transmission-gate-mux/ | #cpl-fig3a-xor-mux | — | CPL 邏輯模組：XOR／XNOR 與互補多工器 |
| digital-integrated-circuits/transmission-gate-mux/ | #cpl-fig3b-and-or | — | 三輸入 CPL：AND／NAND 與 OR／NOR |
| digital-integrated-circuits/transmission-gate-mux/ | #cpl-fig3b-xor | — | 三輸入 CPL：XOR／XNOR |
| digital-integrated-circuits/transmission-gate-mux/ | #cpl-fig4-sum-buffer | — | CPL 全加器：把原始和位元轉成輸出 S |
| digital-integrated-circuits/transmission-gate-mux/ | #logic-families-fig847-static-comparison | — | 圖 8.47：三種二選一多工器的差別 |
| digital-integrated-circuits/transmission-gate-mux/ | #logic-families-fig847-domino | — | 圖 8.47：單軌和雙軌 Domino 多工器 |
| digital-integrated-circuits/transmission-gate-mux/ | #logic-families-fig847-pass-restoration | — | 圖 8.47：CPL、EEPL、DCVSPG 怎麼補回高電位？ |
| digital-integrated-circuits/transmission-gate-mux/ | #four-pole-split-keeper | — | 四選一的另外兩種接法：分開中點，或用回授補高電位 |
| logic/induction/ | #induction-next-difference | — | 等式型：先找相鄰兩步的差 |
| logic/induction/ | #courtyard-four-square-construction | — | 實際鋪一遍：從中央一塊接到四個小方形 |
| mathematics/graph-dag-scheduling/ | #longest-decreasing-subsequence | — | 在原順序裡找出最長遞減子序列 |
| mathematics/number-theory/linear/ | #positive-lattice-points | — | 直線上的格點：只留下正整數解 |
| systemverilog/uvm-agent/ | #uvm-agent-config-object | — | Agent 的設定物件：模式由 Agent 使用，介面由子元件使用 |
| uvm/coverage-regression/ | #uvm-monitor-covergroup-sampling | — | UVM 功能覆蓋率：取樣一次交易，還是逐拍取樣？ |
| uvm/coverage-regression/ | #uvm-monitor-cross-coverage | — | 交叉覆蓋率：兩種情境都出現過，不代表它們一起出現過 |
| uvm/environment-phases/ | #uvm-env-topology | — | UVM Environment：用設定決定要建幾個 Agent |
| uvm/environment-phases/ | #uvm-sequence-explicit-objection | — | 由 Sequence 管理 objection：先交給它正確的 phase |
| uvm/environment-phases/ | #uvm-phase-ready-to-end | — | phase_ready_to_end：最後一筆交易還沒到，先別收尾 |
| uvm/environment-phases/ | #uvm-objection-drain-time | — | Drain time：本層歸零後，何時通知上一層？ |
| uvm/transactions/ | #uvm-sequence-class | — | 自訂 UVM Sequence：同一套交易流程可以換一種刺激 |
| uvm/transactions/ | #uvm-sequence-callback-order | — | UVM 序列回呼：送一筆資料，與啟動子序列有什麼不同？ |
| uvm/transactions/ | #uvm-inline-constraints | — | 送出交易時加條件：Inline Constraints |
| uvm/transactions/ | #uvm-inline-subsequence | — | 為子序列加條件，不等於限制它送出的每筆交易 |
| uvm/transactions/ | #uvm-default-sequence | — | UVM Default Sequence：讓指定的 Sequencer 在指定階段啟動 |
| uvm/transactions/ | #uvm-transaction-factory-scope | — | 用 Factory 只換某一個 Sequencer 的交易 |
| uvm/transactions/ | #uvm-tlm-driver-get-peek | — | TLM driver：用 get 或 peek 決定何時放行下一筆 |
| uvm/transactions/ | #uvm-monitor-checks-coverage | — | UVM Monitor：關掉檢查或覆蓋率，還會回報交易嗎？ |
| uvm/transactions/ | #uvm-monitor-switch-config | — | UVM Monitor 設定：只關掉指定一個 Monitor 的檢查 |
| uvm/transactions/ | #uvm-interface-assert-assume | — | 介面斷言：用 assert 檢查 DUT，用 assume 約束環境 |
| uvm/transactions/ | #uvm-interface-check-control | — | 關掉 Monitor 的檢查，為什麼介面還會報錯？ |
| vlsi-design/resource-binding-datapath/ | #lecture-binding-graph-numbers-p9-p13 | — | 看相容與衝突，求最少共用幾顆 |
| vlsi-design/resource-binding-datapath/ | #lecture-binding-comparability-interval-p15-p18 | — | 排程已固定，為什麼衝突圖比較好解？ |
| vlsi-design/resource-binding-datapath/ | #lecture-binding-ilp-p22 | — | 把固定排程的資源綁定寫成 0、1 限制 |
| vlsi-design/resource-binding-datapath/ | #lecture-binding-hierarchy-branch-p23-p25 | — | 重複呼叫與分支：區間圖的保證何時失效？ |
| vlsi-design/resource-binding-datapath/ | #lecture-register-lifetimes-p26-p28 | — | 暫存器能不能共用，要看值保存到何時 |
| vlsi-design/resource-binding-datapath/ | #lecture-register-circular-lifetimes-p29-p31 | — | 跨到下一輪的值，暫存器不能提早放掉 |
| vlsi-design/resource-binding-datapath/ | #lecture-multiport-memory-binding-p32-p35 | — | 多埠記憶體：同一拍要存取幾個變數？ |
| vlsi-design/resource-binding-datapath/ | #lecture-bus-sharing-p36-p37 | — | 幾筆資料可以共用一條匯流排？ |
| vlsi-design/resource-constrained-scheduling/ | #lecture-force-directed-p30-p32 | — | 還沒選定每拍做什麼，先估哪一拍擠 |
| vlsi-design/resource-constrained-scheduling/ | #lecture-force-score-p33-p39 | — | 力導向排程：自身代價與連帶代價 |
| vlsi-design/resource-constrained-scheduling/ | #lecture-force-repeat-p40-p41 | — | 力導向排程：每輪選一組，再重算 |
| vlsi-design/resource-constrained-scheduling/ | #lecture-lp-and-milp-p42-p44 | — | 線性規劃：先找可行範圍，再找最高分 |
| vlsi-design/resource-constrained-scheduling/ | #lecture-ilp-start-occupancy-p45-p49 | — | 整數排程：分清「開始拍」和「占用拍」 |
| vlsi-design/resource-constrained-scheduling/ | #lecture-ilp-constraints-p50-p54 | — | 整數排程：相依、資源上限與最短完成時間 |
| vlsi-design/resource-constrained-scheduling/ | #lecture-mr-lcs-p55 | — | 固定期限的最小資源成本排程（MR-LCS） |

## 頁面已改、索引沒跟上（11）

| 頁面 | 欄位 | 現有索引 | 重建 |
|---|---|---|---|
| digital-integrated-circuits/inverter-delay/ | #measure-delay | 在 Lab 裡量兩次、暫態延遲、tPHL、tPLH、propagation delay | measure-delay、主線二｜在 Lab 裡量兩次、暫態延遲、負載電容 |
| digital-integrated-circuits/inverter-delay/ | #load-and-delay | 負載變大，為什麼輸出走得比較慢？、負載電容、Cload | load-and-delay、主線三｜負載變大，為什麼輸出走得比較慢？、負載電容、Cload |
| digital-integrated-circuits/inverter-trip-point-sizing/ | #在-vinvout-時列一次-kcl | 在 Vin＝Vout 時列一次 KCL | 在-vinvout-時列一次-kcl、主線一｜切換點是兩顆電晶體拉成平手的地方、切換點、KCL、電流平衡 |
| digital-integrated-circuits/inverter-trip-point-sizing/ | #只讓-pmos-變寬 | 只讓 PMOS 變寬 | 只讓-pmos-變寬、主線三｜只讓 PMOS 變寬，切換點移多少？、PMOS 寬度、βp/βn |
| digital-integrated-circuits/mosfet-current-regions/ | #先判工作區 | 先判工作區 | 先判工作區、主線一｜先判斷電晶體在哪一區、工作區、截止、三極區、飽和區、過驅電壓 |
| digital-integrated-circuits/mosfet-current-regions/ | #算同一顆反相器的下拉電流 | 算同一顆反相器的下拉電流 | 算同一顆反相器的下拉電流、主線二｜算同一顆反相器的下拉電流、下拉電流、β、KP |
| digital-integrated-circuits/mosfet-current-regions/ | #channel-length-modulation | 進入飽和後，電流還會增加嗎？ | channel-length-modulation、加深二｜進入飽和後，電流還會增加嗎？、通道長度調變、λ |
| digital-integrated-circuits/mosfet-current-regions/ | #接回課程裡的-1755-kω | 接回課程裡的 1.755 kΩ | 接回課程裡的-1755-kω、主線三｜後面 RC 課文用的 1.755 kΩ 從哪來、等效電阻、工作點 |
| digital-integrated-circuits/overview/ | #section-1 | 把同一筆加法看成四個問題 | section-1、主線二｜把同一筆加法看成四個問題、RTL、合成、閘級網表、擺放和繞線 |
| digital-integrated-circuits/overview/ | #section-2 | 先分清楚算得對與來得及 | section-2、主線三｜先分清楚算得對與來得及、功能模擬、時序、速度、功耗、面積 |
| digital-integrated-circuits/overview/ | #capstone | 結課實作｜從反相器到四位元註冊加法器 | capstone、延伸｜結課實作：從反相器到四位元註冊加法器 |
