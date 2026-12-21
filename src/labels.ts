import type { SupportedLocale } from "@openrin/contracts/lite";

export interface ShiueLabels {
  articlesHeading: string;
  skipToContent: string;
  menuOpen: string;
  menuClose: string;
  navMore: string;
  adminDashboard: string;
  awayHeading: string;
  tocLabel: string;
  tocShortLabel: string;
  licenseBefore: string;
  licenseAfter: string;
  tagsCount: (count: number) => string;
  friendsCount: (count: number) => string;
  browseTags: string;
  searchLink: string;
  protectedBadge: string;
  protectedTitle: string;
  protectedDesc: string;
  passwordHintLabel: string;
  passwordPlaceholder: string;
  showPassword: string;
  hidePassword: string;
  unlockButton: string;
  categoriesTitle: string;
  categoriesSubtitle: string;
  categoriesEmpty: string;
  categoriesEmptyDetail: string;
  allCategories: string;
  categoriesCount: (count: number) => string;
}

const LABELS: Record<SupportedLocale, ShiueLabels> = {
  "zh-CN": {
    articlesHeading: "文章",
    skipToContent: "跳至正文",
    menuOpen: "打开导航菜单",
    menuClose: "关闭导航菜单",
    navMore: "更多",
    adminDashboard: "管理后台",
    awayHeading: "暂时离开",
    tocLabel: "文章目录",
    tocShortLabel: "目录",
    licenseBefore: "本文采用 ",
    licenseAfter: " 许可，转载请注明出处。",
    tagsCount: (count) => `共 ${count} 个标签`,
    friendsCount: (count) => `${count} 位朋友`,
    browseTags: "浏览归档",
    searchLink: "搜索文章 →",
    protectedBadge: "加密",
    protectedTitle: "此文章已加密",
    protectedDesc: "输入访问密码即可查看完整内容",
    passwordHintLabel: "密码提示",
    passwordPlaceholder: "输入访问密码",
    showPassword: "显示密码",
    hidePassword: "隐藏密码",
    unlockButton: "解锁阅读",
    categoriesTitle: "分类",
    categoriesSubtitle: "按层级分类浏览文章",
    categoriesEmpty: "暂无分类。",
    categoriesEmptyDetail: "该分类下暂无已发布文章。",
    allCategories: "全部分类",
    categoriesCount: (count) => `共 ${count} 个分类`,
  },
  "zh-TW": {
    articlesHeading: "文章",
    skipToContent: "跳至正文",
    menuOpen: "開啟導航選單",
    menuClose: "關閉導航選單",
    navMore: "更多",
    adminDashboard: "管理後台",
    awayHeading: "暫時離開",
    tocLabel: "文章目錄",
    tocShortLabel: "目錄",
    licenseBefore: "本文採用 ",
    licenseAfter: " 授權，轉載請註明出處。",
    tagsCount: (count) => `共 ${count} 個標籤`,
    friendsCount: (count) => `${count} 位朋友`,
    browseTags: "瀏覽歸檔",
    searchLink: "搜尋文章 →",
    protectedBadge: "加密",
    protectedTitle: "此文章已加密",
    protectedDesc: "輸入存取密碼即可查看完整內容",
    passwordHintLabel: "密碼提示",
    passwordPlaceholder: "輸入存取密碼",
    showPassword: "顯示密碼",
    hidePassword: "隱藏密碼",
    unlockButton: "解鎖閱讀",
    categoriesTitle: "分類",
    categoriesSubtitle: "依階層分類瀏覽文章",
    categoriesEmpty: "尚無分類。",
    categoriesEmptyDetail: "此分類下尚無已發布文章。",
    allCategories: "全部分類",
    categoriesCount: (count) => `共 ${count} 個分類`,
  },
  en: {
    articlesHeading: "Articles",
    skipToContent: "Skip to content",
    menuOpen: "Open navigation menu",
    menuClose: "Close navigation menu",
    navMore: "More",
    adminDashboard: "Admin Dashboard",
    awayHeading: "Temporarily away",
    tocLabel: "Table of contents",
    tocShortLabel: "Contents",
    licenseBefore: "Licensed under ",
    licenseAfter: ". Please credit when sharing.",
    tagsCount: (count) => `${count} tags`,
    friendsCount: (count) => `${count} friends`,
    browseTags: "Browse archive",
    searchLink: "Search posts →",
    protectedBadge: "Protected",
    protectedTitle: "Password Protected",
    protectedDesc: "Enter the password to view the full post",
    passwordHintLabel: "Hint",
    passwordPlaceholder: "Enter password",
    showPassword: "Show password",
    hidePassword: "Hide password",
    unlockButton: "Unlock",
    categoriesTitle: "Categories",
    categoriesSubtitle: "Browse articles by hierarchical category",
    categoriesEmpty: "No categories yet.",
    categoriesEmptyDetail: "No published articles in this category.",
    allCategories: "All Categories",
    categoriesCount: (count) => `${count} categories`,
  },
  ja: {
    articlesHeading: "記事",
    skipToContent: "本文へスキップ",
    menuOpen: "メニューを開く",
    menuClose: "メニューを閉じる",
    navMore: "その他",
    adminDashboard: "管理画面",
    awayHeading: "一時離脱中",
    tocLabel: "目次",
    tocShortLabel: "目次",
    licenseBefore: "この記事は ",
    licenseAfter: " ライセンスの下で公開されています。",
    tagsCount: (count) => `${count} 個のタグ`,
    friendsCount: (count) => `${count} 人のフレンド`,
    browseTags: "アーカイブを見る",
    searchLink: "記事を検索 →",
    protectedBadge: "保護済み",
    protectedTitle: "パスワード保護された記事",
    protectedDesc: "閲覧するにはパスワードを入力してください",
    passwordHintLabel: "ヒント",
    passwordPlaceholder: "パスワードを入力",
    showPassword: "パスワードを表示",
    hidePassword: "パスワードを隠す",
    unlockButton: "ロック解除",
    categoriesTitle: "カテゴリー",
    categoriesSubtitle: "階層別のカテゴリーから記事を探す",
    categoriesEmpty: "カテゴリーはまだありません。",
    categoriesEmptyDetail: "このカテゴリーに公開された記事はありません。",
    allCategories: "すべてのカテゴリー",
    categoriesCount: (count) => `${count} 件のカテゴリー`,
  },
};

export function getShiueLabels(locale: SupportedLocale): ShiueLabels {
  return LABELS[locale] ?? LABELS["zh-CN"];
}
