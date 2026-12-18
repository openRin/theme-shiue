import type { ThemeSettingsSchema } from "@openrin/contracts/lite";

export const themeShiueSettingsSchema = [
  {
    key: "accentColor",
    label: "Accent Color",
    description: "Rose-pink link, active TOC, and license accent color",
    i18n: {
      "zh-CN": {
        label: "强调色",
        description: "用于链接、当前目录项与文章许可协议的玫红强调色",
      },
      "zh-TW": {
        label: "強調色",
        description: "用於連結、目前目錄項目與文章授權條款的玫紅強調色",
      },
      ja: {
        label: "アクセントカラー",
        description: "リンク・アクティブな目次・記事ライセンスに使用するローズピンクのアクセントカラー",
      },
    },
    type: "color",
    defaultValue: "#d61c59",
  },
  {
    key: "maxColumns",
    label: "Max Masonry Columns",
    i18n: {
      "zh-CN": { label: "最大列数" },
      "zh-TW": { label: "最大欄數" },
      ja: { label: "最大列数" },
    },
    type: "select",
    defaultValue: "4",
    options: [
      {
        label: "2 Columns",
        value: "2",
        i18n: { "zh-CN": "2 列", "zh-TW": "2 欄", ja: "2列" },
      },
      {
        label: "3 Columns",
        value: "3",
        i18n: { "zh-CN": "3 列", "zh-TW": "3 欄", ja: "3列" },
      },
      {
        label: "4 Columns",
        value: "4",
        i18n: { "zh-CN": "4 列", "zh-TW": "4 欄", ja: "4列" },
      },
    ],
  },
  {
    key: "enableMasonry",
    label: "Enable Waterfall Masonry",
    i18n: {
      "zh-CN": { label: "启用瀑布流布局" },
      "zh-TW": { label: "啟用瀑布流版面" },
      ja: { label: "メイソンリー表示を有効化" },
    },
    type: "boolean",
    defaultValue: true,
  },
  {
    key: "showCoverInList",
    label: "Show Cover Image in List",
    i18n: {
      "zh-CN": { label: "文章列表显示封面图" },
      "zh-TW": { label: "文章列表顯示封面圖" },
      ja: { label: "記事一覧でカバー画像を表示" },
    },
    type: "boolean",
    defaultValue: true,
  },
  {
    key: "showCoverInEntry",
    label: "Show Cover Image in Entry",
    i18n: {
      "zh-CN": { label: "文章详情显示封面图" },
      "zh-TW": { label: "文章詳情顯示封面圖" },
      ja: { label: "記事詳細でカバー画像を表示" },
    },
    type: "boolean",
    defaultValue: false,
  },
  {
    key: "footerSince",
    label: "Copyright Start Year",
    i18n: {
      "zh-CN": { label: "版权起始年份" },
      "zh-TW": { label: "版權起始年份" },
      ja: { label: "コピーライト開始年" },
    },
    type: "text",
    defaultValue: "2020",
  },
  {
    key: "articleLicense",
    label: "Article License",
    i18n: {
      "zh-CN": { label: "文章许可协议" },
      "zh-TW": { label: "文章授權條款" },
      ja: { label: "記事ライセンス" },
    },
    type: "text",
    defaultValue: "CC BY-NC-SA 4.0",
  },
  {
    key: "articleLicenseUrl",
    label: "License URL",
    i18n: {
      "zh-CN": { label: "许可协议链接" },
      "zh-TW": { label: "授權連結" },
      ja: { label: "ライセンス URL" },
    },
    type: "text",
    defaultValue: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
  },
] as const satisfies ThemeSettingsSchema;
