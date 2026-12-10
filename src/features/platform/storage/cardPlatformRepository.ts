import AsyncStorage from '@react-native-async-storage/async-storage';
import { createCardPlatformStore } from './cardPlatformStore';

export const cardPlatformStore = createCardPlatformStore({
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: (key) => AsyncStorage.removeItem(key),
});
