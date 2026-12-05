import { Alert } from 'react-native';
import { getErrorMessage } from '@/src/api/client';
import { placesAPI } from '@/src/api/places';
import { usersAPI } from '@/src/api/users';
import { displayName, ReportReason, User } from '@/src/types';
import { chooseOption } from './chooseOption';
import { t } from '@/src/i18n';

/**
 * Report and block flows, shared by the place and friends screens.
 * The App Store requires apps with user content to offer both.
 */

export function confirmBlock(user: Pick<User, 'id' | 'firstName' | 'lastName' | 'username'>, onBlocked: () => void) {
  Alert.alert(
    t.safety.blockTitle(displayName(user)),
    t.safety.blockMessage,
    [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.safety.block,
        style: 'destructive',
        onPress: async () => {
          try {
            await usersAPI.block(user.id);
            onBlocked();
          } catch (error) {
            Alert.alert(t.common.error, getErrorMessage(error, t.safety.blockError));
          }
        },
      },
    ]
  );
}

export function reportPlace(placeId: number) {
  const send = async (reason: ReportReason) => {
    try {
      await placesAPI.reportPlace(placeId, reason);
      Alert.alert(t.safety.reportThanksTitle, t.safety.reportThanksMessage);
    } catch (error) {
      Alert.alert(t.common.error, getErrorMessage(error, t.safety.reportError));
    }
  };

  chooseOption(
    t.safety.reportPlace,
    [
      { label: t.safety.reasonInappropriate, onPress: () => send('INAPPROPRIATE') },
      { label: t.safety.reasonSpam, onPress: () => send('SPAM') },
      { label: t.safety.reasonOther, onPress: () => send('OTHER') },
    ],
    t.safety.reportQuestion
  );
}
