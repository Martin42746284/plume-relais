import { View, TouchableOpacity, Text, StyleSheet, Share } from 'react-native';
import { useState } from 'react';
import { colors, spacing, borderRadius, typography, shadows } from '../styles/theme';

interface StoryActionBarProps {
  totalReactions: number;
  totalComments: number;
  userHasReacted: boolean;
  onReactionPress: () => void;
  onCommentPress: () => void;
  onSharePress?: () => void;
  storyTitle: string;
  deepLink?: string;
}

export function StoryActionBar({
  totalReactions,
  totalComments,
  userHasReacted,
  onReactionPress,
  onCommentPress,
  onSharePress,
  storyTitle,
  deepLink,
}: StoryActionBarProps) {
  const [shareLoading, setShareLoading] = useState(false);

  const handleShare = async () => {
    if (onSharePress) {
      onSharePress();
      return;
    }

    try {
      setShareLoading(true);
      const message = `Check out "${storyTitle}" - a collaborative story on Plume Relais!\n\n${deepLink || ''}`;
      
      await Share.share({
        message,
        title: storyTitle,
      });
    } catch (error) {
      console.error('Share error:', error);
    } finally {
      setShareLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Action buttons row */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.action, userHasReacted && styles.actionActive]}
          onPress={onReactionPress}
        >
          <Text style={[styles.icon, userHasReacted && styles.iconActive]}>❤️</Text>
          <Text style={[styles.label, userHasReacted && styles.labelActive]}>
            {totalReactions > 0 ? totalReactions : 'J\'aime'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.action} onPress={onCommentPress}>
          <Text style={styles.icon}>💬</Text>
          <Text style={styles.label}>
            {totalComments > 0 ? totalComments : 'Commenter'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.action} 
          onPress={handleShare}
          disabled={shareLoading}
        >
          <Text style={styles.icon}>↗️</Text>
          <Text style={styles.label}>Partager</Text>
        </TouchableOpacity>
      </View>

      {/* Divider */}
      <View style={styles.divider} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.neutral.white,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[200],
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  actionActive: {
    backgroundColor: colors.primaryLight,
  },
  icon: {
    fontSize: 20,
  },
  label: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[700],
  },
  labelActive: {
    color: colors.primary,
  },
  iconActive: {
    opacity: 0.7,
  },
  divider: {
    height: 1,
    backgroundColor: colors.neutral[200],
  },
});
