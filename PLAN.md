# WorkMarkdown 0.1

## 已實作
- 以 `@uiw/react-md-editor` 編輯與切換預覽；GFM 預覽忽略 HTML，圖片及連結只展示文字，不執行文件腳本、不載入遠端資源。
- 新增、開啟 `.md`、`.markdown`、`.mdown`、`.mkd`，支援桌面 `files.onOpen`、`pickOpen`、`pickSave`。替換未儲存內容前確認。獨立瀏覽器用選檔與下載。限 UTF-8、128,000 UTF-16 單位，換行正規化為 LF。
- 安裝版僅由可見的前景編輯器處理請求。未儲存內容保留在記憶體，不自動傳送全文，也不從 workflow 還原草稿。DEV 不提供 Agent 工具。
- `read` 分頁讀取（最多 1,024 UTF-16 單位）、`search` 字面搜尋（20 筆）、`outline` 列出 ATX 標題（10 筆）。大型文件先搜尋再讀取。`edit` 在同一同步操作檢查最新 `revision`、零起算位置及非空原文，僅替換該段，回讀核對後才回報 `applied`，不寫入原檔。
- `active-view` 僅允許主機授權的可見視窗以 `register` 取得工作，每 650 ms 更新一次，租約 5 秒。隱藏、關閉或切換文件時送出 `leave`；每次新增或開檔換新 token。唯讀、無擁有者或同時出現兩個有效 token 時拒絕執行。
- 空字串輸入取得目前 `token`；所有非空 JSON（含 `result`）都須帶回相同 token。主機透過 `awaitEditor` 等待回覆；僅在收到 `pending` 時以 `result` 傳入 `{token,id}`。一次一張票證，`busy` 稍後重試。請求有效 10 秒，回覆最多保留 30 秒，下次操作清理；衝突、逾時或未驗證時先重讀，不盲目重試。

## 進階功能（已實作）
- 目錄依 Markdown 語法樹列出文件頂層 ATX 與 Setext 標題，支援跳轉。`section` 以標題位置讀取含子節的章節，`offset` 相對章首；`insert_section` 核對標題後在前方插入，`replace_section` 核對完整章節後替換。新內容須以 ATX 標題起始，須保留與下節之間的換行。
- `items` 分頁列出 GFM 待辦與表格（每頁 10 筆、原文預覽 80 單位）。`check` 核對方框標記，`cell` 核對儲存格原文；側欄與 Agent 共用條件編輯及回讀。各次原文及替換上限 1,024 UTF-16 單位；儲存格限單行，替換不接受直線分隔符。
- 離線數學使用 KaTeX 非信任模式輸出 MathML。Mermaid 僅支援 `graph` 或 `flowchart` 的 LR、TD、TB 方向，每行一條 `A[標籤] --> B[標籤]`，最多 20 條，以純 SVG 逐條繪製。其他語法顯示原碼，不執行 Mermaid 指令。
- 可匯出具 CSP 的獨立靜態 HTML，使用相同預覽，不清除 Markdown 未儲存狀態。12 種介面語系依頁面 `lang` 或瀏覽器語言選擇，不會即時切換。封裝附 PNG 圖示、Vite 授權清單與 UIW MIT 聲明。

## 後續
- 在 Desktop 實機驗證授權、檔案關聯、工具與多人競寫。
- 大檔、多文件、版本比較與可驗證復原、完整 Mermaid 圖表及 PDF 匯出。

## 驗證
在相鄰 `../../mentalok-work/sdk/app-sdk` 可用時執行 `npm ci`、`npm test`、`npm run typecheck`、`npm run build`、`npm run validate`、`npm run smoke`（需本機 Chrome）。`npm run dev` 開啟獨立預覽；封裝輸出為 `dist/app.mentalokapp`。
