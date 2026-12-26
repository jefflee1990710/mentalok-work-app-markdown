/** @module workmarkdown/labels — shared Work locale identifiers; prefer host language hints. */
export const labels={
  en:'New|Open|Save as|Download|Contents|Tasks|Tables|Export HTML|Close|Unsaved|Discard unsaved edits?|Operation failed. Check format, size or revision.|Write Markdown…|Source|Split|Preview|Bold|Italic|Code|Apply|No items|Too large|Untitled'.split('|'),
  'zh-Hant':'新增|開啟|另存新檔|下載|目錄|待辦|表格|匯出 HTML|關閉|未儲存|捨棄未儲存的修改？|操作失敗，請檢查格式、大小或版本。|輸入 Markdown…|原文|分割|預覽|粗體|斜體|程式碼|套用|沒有項目|檔案太大|未命名'.split('|'),
  'zh-Hans':'新建|打开|另存为|下载|目录|待办|表格|导出 HTML|关闭|未保存|放弃未保存的更改？|操作失败，请检查格式、大小或版本。|输入 Markdown…|源码|分屏|预览|粗体|斜体|代码|应用|暂无项目|文件太大|未命名'.split('|'),
  ja:'新規|開く|名前を付けて保存|ダウンロード|目次|タスク|表|HTML 出力|閉じる|未保存|変更を破棄しますか？|形式、サイズ、バージョンを確認してください。|Markdown を入力…|原文|分割|プレビュー|太字|斜体|コード|適用|項目なし|大きすぎます|無題'.split('|'),
  ko:'새 문서|열기|다른 이름으로 저장|다운로드|목차|할 일|표|HTML 내보내기|닫기|저장 안 됨|변경 내용을 버릴까요?|형식, 크기 또는 버전을 확인하세요.|Markdown 입력…|원문|분할|미리보기|굵게|기울임|코드|적용|항목 없음|너무 큼|제목 없음'.split('|'),
  es:'Nuevo|Abrir|Guardar como|Descargar|Índice|Tareas|Tablas|Exportar HTML|Cerrar|Sin guardar|¿Descartar cambios?|Comprueba el formato, tamaño o versión.|Escribe Markdown…|Fuente|Dividir|Vista previa|Negrita|Cursiva|Código|Aplicar|Sin elementos|Demasiado grande|Sin título'.split('|'),
  fr:'Nouveau|Ouvrir|Enregistrer sous|Télécharger|Sommaire|Tâches|Tableaux|Exporter HTML|Fermer|Non enregistré|Ignorer les modifications ?|Vérifiez le format, la taille ou la version.|Écrire en Markdown…|Source|Diviser|Aperçu|Gras|Italique|Code|Appliquer|Aucun élément|Trop volumineux|Sans titre'.split('|'),
  de:'Neu|Öffnen|Speichern unter|Herunterladen|Inhalt|Aufgaben|Tabellen|HTML exportieren|Schließen|Ungespeichert|Änderungen verwerfen?|Format, Größe oder Version prüfen.|Markdown schreiben…|Quelltext|Teilen|Vorschau|Fett|Kursiv|Code|Übernehmen|Keine Einträge|Zu groß|Unbenannt'.split('|'),
  pt:'Novo|Abrir|Salvar como|Baixar|Sumário|Tarefas|Tabelas|Exportar HTML|Fechar|Não salvo|Descartar alterações?|Verifique o formato, tamanho ou versão.|Digite Markdown…|Fonte|Dividir|Prévia|Negrito|Itálico|Código|Aplicar|Nenhum item|Muito grande|Sem título'.split('|'),
  vi:'Mới|Mở|Lưu thành|Tải xuống|Mục lục|Việc cần làm|Bảng|Xuất HTML|Đóng|Chưa lưu|Bỏ thay đổi chưa lưu?|Kiểm tra định dạng, kích thước hoặc phiên bản.|Nhập Markdown…|Nguồn|Chia đôi|Xem trước|Đậm|Nghiêng|Mã|Áp dụng|Không có mục|Quá lớn|Chưa đặt tên'.split('|'),
  th:'ใหม่|เปิด|บันทึกเป็น|ดาวน์โหลด|สารบัญ|งาน|ตาราง|ส่งออก HTML|ปิด|ยังไม่บันทึก|ละทิ้งการเปลี่ยนแปลงหรือไม่|ตรวจสอบรูปแบบ ขนาด หรือเวอร์ชัน|พิมพ์ Markdown…|ต้นฉบับ|แบ่งหน้าจอ|ตัวอย่าง|ตัวหนา|ตัวเอียง|โค้ด|ใช้|ไม่มีรายการ|ใหญ่เกินไป|ไม่มีชื่อ'.split('|'),
  id:'Baru|Buka|Simpan sebagai|Unduh|Daftar isi|Tugas|Tabel|Ekspor HTML|Tutup|Belum disimpan|Buang perubahan?|Periksa format, ukuran, atau versi.|Tulis Markdown…|Sumber|Bagi|Pratinjau|Tebal|Miring|Kode|Terapkan|Tidak ada item|Terlalu besar|Tanpa judul'.split('|'),
};
export function locale(tag:string):keyof typeof labels {
  const lang=tag.toLowerCase().split('-')[0];
  if(lang==='zh') return /hant|hk|mo|tw/i.test(tag)?'zh-Hant':'zh-Hans';
  return Object.hasOwn(labels,lang)?lang as keyof typeof labels:'en';
}
export const language=locale(typeof document==='undefined'?'en':document.documentElement.lang || navigator.language);
const [create,open,save,download,toc,tasks,tables,html,close,dirty,discard,error,placeholder,source,split,preview,bold,italic,code,apply,empty,large,untitled]=labels[language];
export const t={create,open,save,download,toc,tasks,tables,html,close,dirty,discard,error,placeholder,source,split,preview,bold,italic,code,apply,empty,large,untitled};
