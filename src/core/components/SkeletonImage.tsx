import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  View,
  type ImageResizeMode,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors } from '../theme';

type SkeletonImageProps = {
  uri: string;
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  resizeMode?: ImageResizeMode;
  borderRadius?: number;
};

/**
 * Renders a network image with an animated skeleton shimmer overlay
 * until the remote image finishes downloading (prevents blank-box flicker).
 */
export function SkeletonImage({
  uri,
  style,
  containerStyle,
  resizeMode = 'cover',
  borderRadius = 0,
}: SkeletonImageProps) {
  const isRemote = uri.startsWith('http://') || uri.startsWith('https://');
  const [loading, setLoading] = useState<boolean>(isRemote);
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    setLoading(uri.startsWith('http://') || uri.startsWith('https://'));
  }, [uri]);

  useEffect(() => {
    if (!loading) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.95,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [loading, opacity]);

  return (
    <View style={[styles.wrap, containerStyle]}>
      <Image
        source={{ uri }}
        style={[styles.image, style]}
        resizeMode={resizeMode}
        onLoadEnd={() => setLoading(false)}
        onError={() => setLoading(false)}
      />
      {loading ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.skeleton,
            { borderRadius, opacity },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  skeleton: {
    backgroundColor: colors.border,
  },
});
