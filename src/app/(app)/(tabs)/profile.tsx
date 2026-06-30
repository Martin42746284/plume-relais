import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuthStore } from '../../../store/authStore';
import { useReputationStore } from '../../../store/reputationStore';
import { useImageUpload } from '../../../hooks/useImageUpload';
import { useToastStore } from '../../../store/toastStore';
import { BadgeDisplay } from '../../../components/BadgeDisplay';
import { colors, spacing, borderRadius, typography, shadows } from '../../../styles/theme';
import { supabase } from '../../../utils/supabase';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, profile, signOut, setProfile } = useAuthStore();
  const { userBadges, fetchUserBadges } = useReputationStore();
  const { selectAndUpload, uploading } = useImageUpload();
  const { addToast } = useToastStore();
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        fetchUserBadges(user.id);
      }
    }, [user?.id, fetchUserBadges])
  );

  const handleLogout = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  const handleUploadAvatar = async () => {
    if (!user?.id) return;

    setUploadingAvatar(true);
    try {
      const result = await selectAndUpload('avatars', `${user.id}`);
      if (!result) {
        addToast('Failed to upload avatar', 'error');
        return;
      }

      // Update profile in Supabase
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: result.url })
        .eq('id', user.id);

      if (error) throw error;

      // Update local state
      if (profile) {
        setProfile({ ...profile, avatar_url: result.url });
      }

      addToast('Avatar updated successfully', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upload avatar';
      addToast(message, 'error');
      console.error('Avatar upload error:', err);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const avatarUrl = profile?.avatar_url;
  const initials = (profile?.username || '?').substring(0, 1).toUpperCase();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={[styles.header, shadows.lg]}>
        {/* Avatar */}
        <TouchableOpacity
          style={styles.avatarContainer}
          onPress={handleUploadAvatar}
          disabled={uploadingAvatar || uploading}
        >
          {uploadingAvatar || uploading ? (
            <View style={[styles.avatarPlaceholder, styles.avatarLoading]}>
              <ActivityIndicator size="large" color={colors.neutral.white} />
            </View>
          ) : avatarUrl ? (
            <>
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
              <View style={styles.editBadge}>
                <Text style={styles.editBadgeText}>📷</Text>
              </View>
            </>
          ) : (
            <>
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
              <View style={styles.editBadge}>
                <Text style={styles.editBadgeText}>📷</Text>
              </View>
            </>
          )}
        </TouchableOpacity>

        {/* User Info */}
        <View style={styles.userInfo}>
          <Text style={styles.username}>{profile?.username || 'User'}</Text>
          <Text style={styles.email}>{profile?.email || ''}</Text>
          <Text style={styles.tapToChange}>Tap avatar to change photo</Text>
        </View>
      </View>

      {/* Badges Section */}
      {userBadges.length > 0 && (
        <View style={styles.badgesSection}>
          <Text style={styles.sectionTitle}>Your Achievements</Text>
          <BadgeDisplay badges={userBadges} />
        </View>
      )}

      {/* Stats Section */}
      <View style={styles.statsSection}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>-</Text>
          <Text style={styles.statLabel}>Stories</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>-</Text>
          <Text style={styles.statLabel}>Contributions</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{userBadges.length}</Text>
          <Text style={styles.statLabel}>Badges</Text>
        </View>
      </View>

      {/* Logout Button */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.logoutButton, shadows.sm]}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral[50],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral.white,
    padding: spacing.lg,
    gap: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  avatarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.neutral[200],
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLoading: {
    backgroundColor: colors.neutral[400],
  },
  avatarInitials: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral.white,
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.neutral.white,
  },
  editBadgeText: {
    fontSize: typography.fontSize.base,
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  email: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
    marginBottom: spacing.xs,
  },
  tapToChange: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[400],
    fontStyle: 'italic',
  },
  badgesSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    marginBottom: spacing.md,
  },
  statsSection: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  statValue: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[500],
    fontWeight: typography.fontWeight.semibold,
  },
  actions: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  logoutButton: {
    backgroundColor: colors.danger,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  logoutText: {
    color: colors.neutral.white,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
});
