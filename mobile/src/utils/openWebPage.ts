import { Alert, Linking } from 'react-native';
import { WEB_URL } from '@/src/api/client';
import { t } from '@/src/i18n';

/** Pages served by the backend website, required by the App Store to be reachable from the app. */
export type WebPage = '/privacy' | '/terms' | '/support';

/** Each page has an English and a Turkish section; a Turkish phone opens straight at the Turkish one. */
export function openWebPage(page: WebPage) {
  const url = WEB_URL + page + t.web.section;
  Linking.openURL(url).catch(() => Alert.alert(t.common.couldNotOpenPage, url));
}
