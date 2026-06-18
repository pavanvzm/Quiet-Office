// YouTube Icon Component

import React from 'react';
import { View, StyleSheet } from 'react-native';

interface YouTubeIconProps {
  size?: number;
  color?: string;
}

export const YouTubeIcon: React.FC<YouTubeIconProps> = ({ 
  size = 24, 
  color = '#FF0000' 
}) => {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <View
        style={[
          styles.icon,
          {
            borderLeftWidth: size * 0.3,
            borderRightWidth: size * 0.3,
            borderTopWidth: size * 0.2,
            borderBottomWidth: size * 0.2,
            borderLeftColor: color,
          }
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    marginLeft: 2,
  },
});
