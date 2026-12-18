import type { ThemeMetadata } from "@openrin/contracts/lite";
import { themeShiueSettingsSchema } from "./settings.ts";

export const themeShiueMeta: ThemeMetadata = {
  id: "shiue",
  name: "Shiue",
  version: "1.0.0",
  description:
    "Minimalist sticky pill header, Peace-style Masonry waterfall cards, and rose-pink typography inspired by OXeu/shiue.",
  i18n: {
    "zh-CN": {
      name: "Shiue",
      description:
        "极简吸顶胶囊导航栏、Peace 风格 Masonry 瀑布流卡片与玫红阅读排版，灵感源自 OXeu/shiue。",
    },
    "zh-TW": {
      name: "Shiue",
      description:
        "極簡吸頂膠囊導覽列、Peace 風格 Masonry 瀑布流卡片與玫紅閱讀排版，靈感源自 OXeu/shiue。",
    },
    ja: {
      name: "Shiue",
      description:
        "OXeu/shiue に着想を得た、ミニマルなスティッキーピルヘッダー、Peace 風 Masonry ウォーターフォールカード、ローズピンクのタイポグラフィ。",
    },
  },
  author: "Xeu / Rin",
  settingsSchema: themeShiueSettingsSchema,
};

export default themeShiueMeta;
