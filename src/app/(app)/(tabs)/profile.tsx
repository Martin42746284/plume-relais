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
  const [storiesCount, setStoriesCount] = useState(0);
  const [contributionsCount, setContributionsCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        fetchUserBadges(user.id);
        fetchUserStats(user.id);
      }
    }, [user?.id, fetchUserBadges])
  );

  const fetchUserStats = async (userId: string) => {
    try {
      // Fetch stories created by user
      const { data: storiesData, error: storiesError } = await supabase
        .from('stories')
        .select('id')
        .eq('creator_id', userId);

      if (storiesError) {
        console.error('Error fetching stories:', storiesError);
      } else {
        setStoriesCount(storiesData?.length || 0);
      }

      // Fetch contributions by user
      const { data: contributionsData, error: contribError } = await supabase
        .from('contributions')
        .select('id')
        .eq('user_id', userId);

      if (contribError) {
        console.error('Error fetching contributions:', contribError);
      } else {
        setContributionsCount(contributionsData?.length || 0);
      }
    } catch (error) {
      console.error('Error fetching user stats:', error);
    }
  };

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
        addToast('Sélection de photo annulée', 'info');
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
      {/* Header Profile Card */}
      <View style={[styles.headerCard, shadows.md]}>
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
                <Text style={styles.editBadgeText}>✏️</Text>
              </View>
            </>
          ) : (
            <>
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
              <View style={styles.editBadge}>
                <Text style={styles.editBadgeText}>✏️</Text>
              </View>
            </>
          )}
        </TouchableOpacity>

        {/* User Info */}
        <View style={styles.userInfo}>
          <Text style={styles.username}>{profile?.username || 'User'}</Text>
          <Text style={styles.email}>{profile?.email || ''}</Text>
        </View>
      </View>

      {/* Stats Section */}
      <View style={styles.statsSection}>
        <View style={[styles.statCard, shadows.sm]}>
          <Text style={styles.statValue}>{storiesCount}</Text>
          <Text style={styles.statLabel}>Stories</Text>
        </View>
        <View style={[styles.statCard, shadows.sm]}>
          <Text style={styles.statValue}>{contributionsCount}</Text>
          <Text style={styles.statLabel}>Contributions</Text>
        </View>
        <View style={[styles.statCard, shadows.sm]}>
          <Text style={styles.statValue}>{userBadges.length}</Text>
          <Text style={styles.statLabel}>Badges</Text>
        </View>
      </View>

      {/* Badges Section */}
      {userBadges.length > 0 && (
        <View style={styles.badgesSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Réalisations</Text>
            <Text style={styles.sectionIcon}>🏆</Text>
          </View>
          <BadgeDisplay badges={userBadges} />
        </View>
      )}

      {/* Spacer */}
      <View style={{ height: spacing.lg }} />

      {/* Logout Button */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.logoutButton, shadows.md]}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Se déconnecter</Text>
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
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral.white,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.lg,
    gap: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.neutral[100],
  },
  avatarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.neutral[200],
    borderWidth: 3,
    borderColor: colors.primary,
  },
  avatarPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.primaryLight,
  },
  avatarLoading: {
    backgroundColor: colors.neutral[400],
  },
  avatarInitials: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral.white,
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.neutral.white,
  },
  editBadgeText: {
    fontSize: typography.fontSize.lg,
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  email: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
  },
  statsSection: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.neutral[100],
  },
  statValue: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[600],
    fontWeight: typography.fontWeight.semibold,
    textAlign: 'center',
  },
  badgesSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
  },
  sectionIcon: {
    fontSize: 24,
  },
  actions: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  logoutButton: {
    backgroundColor: colors.danger,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  logoutText: {
    color: colors.neutral.white,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: 0.5,
  },
});
