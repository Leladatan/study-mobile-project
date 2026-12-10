import * as Linking from 'expo-linking';
import { Platform, Share } from 'react-native';

export function cardShareUrl(cardId: string): string {
  return Linking.createURL(`/topic/${encodeURIComponent(cardId)}`);
}

export async function shareCard(cardId: string, title: string): Promise<void> {
  const url = cardShareUrl(cardId);

  await Share.share(
    {
      title,
      message: `${title}\n${url}`,
      url: Platform.OS === 'ios' ? url : undefined,
    },
    Platform.OS === 'ios' ? { subject: title } : undefined,
  );
}
