import { useEffect } from 'react';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

export function FavoriteStar({
  selected,
  color,
  activeColor,
  size = 20,
}: {
  selected: boolean;
  color: string;
  activeColor: string;
  size?: number;
}) {
  const scale = useSharedValue(selected ? 1.08 : 1);

  useEffect(() => {
    scale.value = withTiming(selected ? 1.08 : 1, {
      duration: 160,
      reduceMotion: ReduceMotion.System,
    });
  }, [scale, selected]);

  const motionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={motionStyle}>
      <Animated.Text
        style={{
          fontSize: size,
          lineHeight: size + 2,
          color: selected ? activeColor : color,
        }}>
        ★
      </Animated.Text>
    </Animated.View>
  );
}
