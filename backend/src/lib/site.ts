/** Details shown on the public web pages (privacy policy, terms, support). */
export const site = {
  appName: 'Haritaly',
  developer: 'Sude Erdağı',
  /** Set SUPPORT_EMAIL in the hosting environment. The App Store requires a way to contact the developer. */
  supportEmail: process.env.SUPPORT_EMAIL || null,
  /** Set APP_STORE_URL once the app is live: shared maps then link to the App Store instead of this site. */
  appStoreUrl: process.env.APP_STORE_URL || null,
  /** Update this date whenever the privacy policy or the terms change. */
  legalUpdatedAt: '13 December 2026',
  legalUpdatedAtTr: '13 Aralık 2026',
};
