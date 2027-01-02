# 電路實驗平台

一份電路定義，產出電路圖、波形、示意版圖、測試和文章裡的圖與數字。頁面在 `site/courses/labs/elab/`，引擎在 `site/courses/labs/cmos/`。

## 改電路或文章後

```bash
node tools/elab/build-figures.mjs
```

這會把定義產生的圖和數字寫回文章。PR 檢查會跑下面五項，任何一項不過就是紅燈：

```bash
node tools/elab/slim-engine.mjs --check
```

```bash
node tools/elab/compare-engines.mjs
```

```bash
node tools/elab/check-lessons.mjs
```

```bash
node tools/elab/test.mjs
```

```bash
node tools/elab/build-figures.mjs --check
```

瀏覽器實走需要 Playwright，不在 PR 檢查內：`node tools/elab/check-browser.mjs [截圖資料夾]`。

## 定義格式（第 1 版）

範例是 `site/courses/labs/elab/defs/inv-load.json`，檔名要和 `id` 相同。

| 欄位 | 寫什麼 |
| --- | --- |
| `use` | 電晶體參數的名稱與版號，平常用 `teach-180@1`（25 °C）；舊實驗的網表沒寫溫度時用 `teach-180-27c@1`（27 °C，模型相同），課文數字才不會變。改參數要加新版號，不改舊的 |
| `params` | 讀者可調的參數：`value`、`unit`、`min`、`max`，可加 `label`、`step` |
| `parts` | 元件，種類有 `nmos`、`pmos`、`cap`、`res`。接腳填線的名稱，接地寫 `0` |
| `stimuli` | 訊號源，`dc`、`pulse`、`pwl` 三選一。電源要寫 `supply: true` |
| `runs` | `tran` 暫態分析（步長 `step`、結束時間 `stop`），或 `dc` 直流掃描，二選一。見下面的「直流掃描」 |
| `measures` | 延遲寫 `from`／`to`，交越時刻寫 `cross`，某時刻的值寫 `of`／`at`，峰值寫 `peak`，一段時間的最低值寫 `min`／`within` |
| `tests` | `vectors` 真值表、`expect` 上下限、`trend` 趨勢。每項都要寫 `why` |
| `cases` | 具名條件，見下一節 |
| `lesson` | 返回課文的位置 `page`、顯示文字 `title`、舊實驗頁 `old` |
| `watch` | 波形和讀數要列出的線，最多 6 條；某個條件沒有那條線時略過 |
| `figures` | 文章用的圖：`wave`、`schematic`、`layout`，都要寫替代文字 `alt` |

- 尺寸用 µm，電容用 fF，電阻用 Ω，電壓用 V；時間寫成 `80p`、`1n`。
- 數值可以寫 `"{CL}"`，代表用參數 `CL`。
- 測項的上下限由作者依理由填寫，不要拿目前算出的結果回填。
- 不認得的欄位會直接報錯，也不接受原始 SPICE 文字，因為網址可能是別人給的。

## 一份定義，幾個條件

同一課要比較不同接法或輸入時，用 `cases`。每個條件只寫和主電路不同的地方，第一個條件是預設：

```json
"cases": {
  "hold": { "label": "B＝0，無 keeper" },
  "hold-keeper": { "label": "B＝0，有 keeper", "parts": [{ "id": "MK", "kind": "pmos", "d": "D", "g": "O", "s": "VDD", "b": "VDD", "w": 0.15, "l": 0.18 }] }
}
```

- `parts`、`stimuli` 用 `id` 對應：已有的改寫列出的欄位，沒有的就新增。`measures` 用名稱對應。`set` 改參數預設值，`old` 換舊實驗頁的連結。
- 測項和圖寫 `case` 指定條件。測項沒寫 `case` 時，每個條件都會測；圖沒寫時用第一個條件。
- 圖寫 `cases: ["hold", "hold-keeper"]` 會把幾種接法疊在同一張圖。
- 測項的範圍寫 `null`，代表「沒有跨越門檻」才是對的。
- 波形圖可以加 `title`、`colors`；`relative: true` 會把第一個 `marks` 的起點當成 0 ps。替代文字裡的 `{量測名}` 會換成讀值。

## 直流掃描

把一個輸入從某個電壓慢慢調到另一個電壓，每一點都讀穩定後的結果。例子見 `pseudo-nmos`：

```json
"runs": { "dc": { "source": "VA", "from": 0, "to": 1.8, "step": 0.001 } }
```

- `source` 要是固定電壓（`dc`）的輸入，不能是電源或脈波。
- 橫軸是輸入電壓，所以 `at`、`within`、`window` 直接寫數字，單位是 V，例如 `"at": 1.8`。
- 讀值單位用 `V` 或 `uA`；`cross` 量到的是穿越時的輸入電壓。沒有時間，不能量延遲。
- 一次只掃一個輸入；要比較不同尺寸，用圖的 `sweep`。

## 文章怎麼引用

```html
<figure data-elab="inv-load#fall"><figcaption>圖說由作者寫。</figcaption></figure>
<span data-elab-value="inv-load.tpHL?CL=80" data-elab-unit></span>
```

第一行放圖，第二行放數字；`data-elab-unit` 會連單位一起寫。條件寫成 `?case=hold-keeper`，兩個量測中間放「 - 」會寫差值。內容都由腳本填，不要手改。

每一頁該有哪些圖、數字和平台連結，逐項寫在 `tools/elab/bindings.json`。課文少一個或多一個，`--check` 都會失敗，只留下連結也不行。要增減綁定時，同一個 PR 裡一起改這份清單。

換上平台圖時，要把原本的 `<img>` 或 `<svg>` 拿掉；最外層的 `figure` 裡任何一層留著舊圖，`--check` 都會失敗。改寫課文時可以先寫 `<figure data-platform-figure="想要的圖">` 標出圖位，還沒接上電路定義的會列在 `--check` 的輸出裡，不擋發布。

### 圖的大小

- 波形圖桌面寬 480 px，刻度字 16 px；放不下時跟著欄寬縮。寬度由腳本寫進 `<svg>`，課文不要再用 CSS 拉寬。
- 要比較的圖上下疊放，共用同一條時間軸，不要左右並排；並排放不下 480 px。
- 波形會減點：拿掉的點離畫出的線最多 0.05 單位（課文裡約 0.07 px）。讀值和 CSV 用的仍是完整資料。
- 電壓軸平常是 −0.1 V 到電源加 0.1 V，波形超出就自動往外延。
- 只有電阻和電容、從一個訊號源一路串下去的電路，會畫成一條主線：對地電容往下，接到別條線的電容往上。其他接法逐個畫元件，靠線名相連。
- 訊號從源極和汲極之間穿過的電晶體會橫著畫：同兩端的一顆 NMOS 加一顆 PMOS 畫成傳輸閘，同一個輸出的支路排在一起。前一段的輸出再接下一段的串接還不會排，會逐個畫。
- 反相器和傳輸閘接成一圈的鎖存器，電路圖可以加 `gates: true` 改畫閘級圖：反相器是三角形，傳輸閘是方塊，輸出接回輸入的線畫成一整圈。方塊上面接 NMOS 閘極，下面有圓圈的接 PMOS 閘極。目前只認一個輸入閘、一個回授閘、三顆反相器的接法；接法不合時文章產圖會失敗，不會換成別的圖。平台頁認得這種電路時，會自動把閘級圖放在電晶體圖上面。
- 要標出穩定輸入下哪些電晶體導通，電路圖加 `state`，替每個輸入寫 0 或 1，例如 `"state": { "A": 0, "B": 1 }`。導通的電晶體畫粗並寫 ON，截止的寫 OFF，輸出的 0 或 1 由上拉、下拉哪一邊接通得出。替代文字也要寫出同一組輸入（`A＝0`、`B＝1`），不一致會擋下。這種圖不畫負載電容和尺寸；目前只認單獨一級靜態 CMOS 閘，例子見 `nor2`、`aoi21`、`oai31`。
- 電路圖可以加 `file`，例如 `"file": "aoi22-1010.svg"`，產圖時會另存到 `digital-integrated-circuits/measurements/`，給圖說裡的「開原尺寸圖」連結用。`--check` 也會比對這些圖檔，不要手改。
- 要標相對閘寬（沒有單位的比例）時，電路圖加 `widthUnit`，寫一單位等於幾 µm。圖上會把定義裡的寬度換成分數，例如 `P：2/3`；替代文字也要寫出來（`PMOS 寬 2/3`），不一致會擋下。這種圖不畫電容。例子見 `pseudo-nmos`、`footed-sizing`。
- 電路圖可以用 `names` 把元件名換成課文的叫法，例如 `"names": { "MK": "Mkeep" }`，不影響接線。
- 要畫出 keeper 的回授線時，加 `"feedback": "MK"`：這顆 PMOS 的閘極改朝右，用綠線接回後一級的輸出。程式會先確認它和後一級真的接成一圈，不是就失敗。目前只認兩級，例子見 `charge-sharing`。keeper 由幾顆 PMOS 串聯時，整條支路一起翻面，中間的線名也會標出，例子見 `split-keeper`。
- 兩個電路要左右對照時，寫在同一份定義裡，加 `heads` 替每一邊寫標題，用輸出的線名指定，例如 `"heads": { "Y1": "有底部開關", "Y2": "無底部開關" }`。各級固定排成一列。例子見 `footed`。
- 元件多、圖太寬時加 `"large": true`：尺寸字和元件名一樣大，閘極線名寫在線的上方，電容靠近電晶體，手機上才看得清楚。
- 一份定義裡放了兩種接法、想分開畫時，加 `only` 列出要畫的級（用輸出的線名），例如 `"only": ["XA", "YA"]`；`title` 是寫在圖左上角的標題。例子見 `split-keeper`、`footed-sizing`。
- 通道長度比同一電路最短的還長時，尺寸會自動多寫一行 `L`，例子見 `weak-pullup`。
- 並聯的支路照元件在 `parts` 裡的先後，由左排到右。
- 這組教學模型沒有漏電，節點靠電容就能一直撐住。要檢查「靠回授維持」，測項得另外加漏電，做法見 `tg-latch` 的 `leak` 條件。
- 波形圖可以加 `at`（標出取樣時刻）、`rows: true`（每條訊號各一列）；`colors` 寫 `gray` 會畫成灰色虛線，留給輸入用。電路圖可以用 `labels` 換掉圖上的線名，例如 `SB` 顯示成 `S̄`，不影響接線。
- `"live": { "at": "3.06n" }` 打開平台頁的即時互動：拖滑桿時邊拖邊算、滑過導線讀電壓和電流、電流動畫。`at` 是開頁時停在哪一刻（直流掃描寫電壓）。目前只有 `tg-mux2`、`line-coupling`、`pseudo-nmos` 三份試點。每一段導線的電流由 `flow.mjs` 用接點電流守恆推算；有迴圈或兩個出口而分不出來的段落，不畫也不報數字。
- 分列的波形圖（`rows: true`）可以放電流，例如 `id(MP2)`，單位 µA，所有電流共用一個刻度。波形圖也能用 `labels` 換掉圖上的名稱，寫線名或元件名。分列的圖最多 8 條，其他最多 6 條。
- 課文裡的電路圖會放大，最寬 480 px。

## 引擎

- `engine.mjs` 是原版，保留作比對和退路。`engine-slim.mjs` 與 `spice-*.wasm.gz` 由 `slim-engine.mjs` 產生，不要手改。
- 要退回原版，把 `spice-core.mjs` 的 `SLIM` 改成 `./engine.mjs`。
- 瀏覽器不支援解壓縮時會自動用原版；不支援模組 Worker 時改在頁面內執行。
- Worker 建構失敗、啟動途中當掉，或遲遲沒有就緒（程式 15 秒沒回應、引擎 2 分鐘沒載完），也改在頁面內執行；就緒之後才壞掉，則下一次模擬重新啟動 Worker。

## 發布前檢查

`publish-pages.yml` 會先跑 `check-circuit.yml`，沒過就不會發布。瀏覽器檢查 `check-browser.mjs` 不在 CI 裡，改引擎或平台時要在本機跑。

## 目前的限制

- 版圖一次只畫一級靜態 CMOS 閘，最多 8 對電晶體；畫不出時會說明原因。
- 動態電路和位準轉換器的輸出要看先前狀態，所以不提供靜態真值表。
- 直流掃描一次只掃一個輸入電壓。還沒有開關、受控源、子電路和舊 JSON 匯入，留給後續批次。
