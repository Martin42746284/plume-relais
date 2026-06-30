import { useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../../store/authStore';
import { useNotifications } from '../../../hooks/useNotifications';
import { AnimatedFade, AnimatedSlide } from '../../../components/AnimatedFade';
import { colors, spacing, borderRadius, typography, shadows } from '../../../styles/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { user, profile, checkSession } = useAuthStore();

  // Initialize notifications
  useNotifications();

  // Load profile after user logs in
  useEffect(() => {
    if (user && !profile) {
      checkSession();
    }
  }, [user]);

  return (
    <ScrollView style={styles.container}>
      <AnimatedFade duration={600}>
        <View style={[styles.header, shadows.md]}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.greeting}>Bienvenue!</Text>
              <Text style={styles.username}>{profile?.username || 'Utilisateur'}</Text>
            </View>
            {profile?.avatar_url ? (
              <Image
                source={{ uri: profile.avatar_url }}
                style={styles.avatarImage}
              />
            ) : (
              <View style={styles.headerBadge}>
                <Text style={styles.badgeText}>
                  {(profile?.username || '?').substring(0, 1).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.headerSubtext}>Prêt à créer des histoires incroyables?</Text>
        </View>
      </AnimatedFade>

      <AnimatedSlide from="bottom" duration={500} delay={200}>
        <View style={styles.heroSection}>
          <Text style={styles.heroTitle}>Plume Relais</Text>
          <Text style={styles.heroSubtitle}>Collaborative Storytelling</Text>
          <Text style={styles.heroDescription}>
            Join the creative relay. Write paragraphs, vote on the best continuations,
            and help craft amazing stories together.
          </Text>
        </View>
      </AnimatedSlide>

      <AnimatedSlide from="bottom" duration={500} delay={400}>
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Actions rapides</Text>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(app)/create-story')}
          >
            <Text style={styles.actionIcon}>+</Text>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Créer une histoire</Text>
              <Text style={styles.actionDesc}>Commencer une nouvelle histoire collaborative</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(app)/(tabs)/stories')}
          >
            <Text style={styles.actionIcon}>*</Text>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Explorer les histoires</Text>
              <Text style={styles.actionDesc}>Rejoindre les histoires ouvertes et voter</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(app)/(tabs)/profile')}
          >
            <Text style={styles.actionIcon}>@</Text>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Mon profil</Text>
              <Text style={styles.actionDesc}>Gérer votre compte</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(app)/invitations')}
          >
            <Text style={styles.actionIcon}>📬</Text>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Invitations</Text>
              <Text style={styles.actionDesc}>Voir les invitations aux histoires</Text>
            </View>
          </TouchableOpacity>
        </View>
      </AnimatedSlide>

      <AnimatedSlide from="bottom" duration={500} delay={600}>
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Comment ça marche</Text>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Create or Join</Text>
              <Text style={styles.stepDesc}>Start a story or join an existing one</Text>
            </View>
          </View>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Contribute</Text>
              <Text style={styles.stepDesc}>Write the next paragraph of the story</Text>
            </View>
          </View>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Vote & Relax</Text>
              <Text style={styles.stepDesc}>Vote for your favorite continuation</Text>
            </View>
          </View>
        </View>
      </AnimatedSlide>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral[50],
  },
  header: {
    padding: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  headerBadge: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.neutral[200],
  },
  badgeText: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: colors.neutral.white,
  },
  greeting: {
    fontSize: typography.fontSize.base,
    color: colors.neutral[500],
    marginBottom: spacing.xs,
  },
  username: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
  },
  headerSubtext: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
    fontStyle: 'italic',
  },
  heroSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing['3xl'],
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.lg,
  },
  heroTitle: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral.white,
    marginBottom: spacing.sm,
  },
  heroSubtitle: {
    fontSize: typography.fontSize.base,
    color: colors.neutral.white,
    marginBottom: spacing.md,
    fontWeight: typography.fontWeight.medium,
    opacity: 0.9,
  },
  heroDescription: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral.white,
    lineHeight: 20,
    opacity: 0.85,
  },
  quickActions: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    marginBottom: spacing.md,
    color: colors.neutral[900],
  },
  actionCard: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.sm,
  },
  actionIcon: {
    fontSize: 32,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  actionDesc: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[500],
  },
  infoSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  step: {
    flexDirection: 'row',
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  stepNumber: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral.white,
  },
  stepContent: {
    flex: 1,
    justifyContent: 'center',
  },
  stepTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  stepDesc: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[500],
  },
});
