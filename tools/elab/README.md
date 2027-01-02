# 電路實驗平台

一份電路定義，產出電路圖、波形、示意版圖、測試和文章裡的圖與數字。頁面在 `site/courses/labs/elab/`，引擎在 `site/courses/labs/cmos/`。

## 改電路或文章後

```bash
node tools/elab/build-figures.mjs
```

這會把定義產生的圖和數字寫回文章。PR 檢查會跑下面四項，任何一項不過就是紅燈：

```bash
node tools/elab/slim-engine.mjs --check
```

```bash
node tools/elab/compare-engines.mjs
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
| `use` | 電晶體參數的名稱與版號，目前只有 `teach-180@1`。改參數要加新版號，不改舊的 |
| `params` | 讀者可調的參數：`value`、`unit`、`min`、`max`，可加 `label`、`step` |
| `parts` | 元件，種類有 `nmos`、`pmos`、`cap`、`res`。接腳填線的名稱，接地寫 `0` |
| `stimuli` | 訊號源，`dc`、`pulse`、`pwl` 三選一。電源要寫 `supply: true` |
| `runs.tran` | 暫態分析的步長和結束時間 |
| `measures` | 延遲寫 `from`／`to`，交越時刻寫 `cross`，某時刻的值寫 `of`／`at`，峰值寫 `peak` |
| `tests` | `vectors` 真值表、`expect` 上下限、`trend` 趨勢。每項都要寫 `why` |
| `figures` | 文章用的圖：`wave`、`schematic`、`layout`，都要寫替代文字 `alt` |

- 尺寸用 µm，電容用 fF，電阻用 Ω，電壓用 V；時間寫成 `80p`、`1n`。
- 數值可以寫 `"{CL}"`，代表用參數 `CL`。
- 測項的上下限由作者依理由填寫，不要拿目前算出的結果回填。
- 不認得的欄位會直接報錯，也不接受原始 SPICE 文字，因為網址可能是別人給的。

## 文章怎麼引用

```html
<figure data-elab="inv-load#fall"><figcaption>圖說由作者寫。</figcaption></figure>
<span data-elab-value="inv-load.tpHL?CL=80" data-elab-unit></span>
```

第一行放圖，第二行放數字；`data-elab-unit` 會連單位一起寫。內容都由腳本填，不要手改。

## 引擎

- `engine.mjs` 是原版，保留作比對和退路。`engine-slim.mjs` 與 `spice-*.wasm.gz` 由 `slim-engine.mjs` 產生，不要手改。
- 要退回原版，把 `spice-core.mjs` 的 `SLIM` 改成 `./engine.mjs`。
- 瀏覽器不支援解壓縮時會自動用原版；不支援模組 Worker 時改在頁面內執行。
- Worker 建構失敗、啟動途中當掉，或遲遲沒有就緒（程式 15 秒沒回應、引擎 2 分鐘沒載完），也改在頁面內執行；就緒之後才壞掉，則下一次模擬重新啟動 Worker。

## 發布前檢查

`publish-pages.yml` 會先跑 `check-circuit.yml`，沒過就不會發布。瀏覽器檢查 `check-browser.mjs` 不在 CI 裡，改引擎或平台時要在本機跑。

## 目前的限制

- 版圖一次只畫一級靜態 CMOS 閘，最多 8 對電晶體；畫不出時會說明原因。
- 還沒有直流掃描、開關、受控源、子電路和舊 JSON 匯入，留給後續批次。
