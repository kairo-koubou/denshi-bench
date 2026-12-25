# 3D電子工作ベンチ

- ビルドなしの静的サイト。`.js` は `<script>` で順番に読み、グローバル（`Circuit` `Missions` `Models` など）でつながる。モジュール化やビルドの追加はしない。
- 入口は4つ: `index.html`（作業机）、`cad.html`（3D設計）、`slicer.html`（印刷準備）、`print.html`（印刷）。共用ファイルを変えたら、読み込んでいる全ページを確かめる。
- `circuit.js` は計算だけ。画面や3Dに依存させない。
- `head.js` はほぼ形のデータ（約750KB）。丸ごと読まない。
- 保存データ（`localStorage` の `bench-v1` `bench-set` `bench-own` `bench-made` `pcFiles`）の形を変えるときは、前の版のデータも読めるようにする。
- 変更したら `/verify` で確かめてから完了とする。
