# 原理探索所｜公開網站

這是公開靜態站。只可提交準備公開的網站檔案，勿把私人原始碼、教材原檔、憑證或協作筆記放進此倉庫。

## 如何更新

1. 管理員把指定協作者加入這個公開倉庫，給予寫入權。
2. 協作者修改 `site/` 下的網頁、圖片或程式，推送至 `main`（也可經過 PR 合併）。
3. 只要 `site/` 有變更，GitHub Actions 就發佈 GitHub Pages；不需要站主逐次切換設定。去 Actions 的發佈流程確認成功再分享連結。

正式站是 https://huangchiwei05180518-arch.github.io/principle-explorer-pages/ 。這裡的更新不會改動 ChatGPT Sites 舊站，舊站目前並存。本站只有靜態內容，閱讀進度只存在讀者的瀏覽器，不會跨裝置同步。

## 提交前檢查

`site/migrated-courses/` 有新增課文、改標題或調整順序時，先更新導覽，再跑檢查：

```bash
node tools/migrated-nav.mjs
```

```bash
node tools/check-site.mjs
```

- 導覽順序讀 `site/course-ui.js`。主站沒有的課文，順序與證據寫在 `tools/migrated-nav.lines.json`；查不到順序就另成一線，不要猜。
- PR 和發佈都會跑同一份檢查，沒通過就不會發佈，線上維持上一版。
- 瀏覽器實走：`node tools/check-browser.mjs`，需要先裝好 Playwright。
