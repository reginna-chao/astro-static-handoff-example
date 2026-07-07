/**
 * 站台設定（品牌佔位）
 *
 * 開新案時主要修改：本檔 + src/styles/global.css 的 @theme 色票字型。
 * 留空字串（''）或空陣列的欄位不會輸出到 HTML / JSON-LD。
 */

export interface OrganizationConfig {
  /** 公司名稱（短） */
  name: string;
  /** 公司法律註冊全名 */
  legalName: string;
  /** 成立日期 yyyy-mm-dd，留空不輸出 */
  foundingDate: string;
  /** Logo 路徑（相對 public/） */
  logo: string;
  /** 客服電話 +886-x-xxxx-xxxx，留空不輸出 */
  telephone: string;
  address: {
    postalCode: string;
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    addressCountry: string;
  };
  /** 社群/外部連結（Wikipedia、FB、YouTube…） */
  sameAs: string[];
}

export interface SiteConfig {
  /** 網站名稱（title 後綴、OG site_name、JSON-LD WebSite.name） */
  name: string;
  /** 頁面標題與網站名稱的分隔符 */
  titleSeparator: string;
  /** 預設頁面描述（頁面可覆寫） */
  description: string;
  /** <html lang> */
  lang: string;
  /** OG 語系 */
  ogLocale: string;
  /** 行動瀏覽器主題色 */
  themeColor: string;
  /** 預設分享圖（相對 public/，FB 建議 1200×630） */
  ogImage: string;
  twitter: {
    /** summary | summary_large_image | app | player */
    card: string;
    /** @帳號，留空不輸出 */
    site: string;
    creator: string;
  };
  organization: OrganizationConfig;
  /** WebSite JSON-LD 是否附 SearchAction（有站內搜尋才開） */
  searchAction: boolean;
}

export const SITE: SiteConfig = {
  name: '專案名稱',
  titleSeparator: ' | ',
  description: '頁面敘述',
  lang: 'zh-Hant-TW',
  ogLocale: 'zh_TW',
  themeColor: '#000000',
  ogImage: '/images/og-img.png',
  twitter: {
    card: 'summary_large_image',
    site: '',
    creator: '',
  },
  organization: {
    name: '公司名稱（短）',
    legalName: '公司名稱（法律註冊全名）',
    foundingDate: '',
    logo: '/images/logo.svg',
    telephone: '',
    address: {
      postalCode: '',
      streetAddress: '',
      addressLocality: '',
      addressRegion: '',
      addressCountry: 'TW',
    },
    sameAs: [],
  },
  searchAction: false,
};

/** 是否為正式環境（控制 noindex 與 robots.txt） */
export const IS_PRODUCTION = import.meta.env.PUBLIC_ENV === 'production';
