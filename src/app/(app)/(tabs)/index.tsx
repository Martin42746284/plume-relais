import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../../store/authStore';
import { useNotifications } from '../../../hooks/useNotifications';
import { AnimatedFade, AnimatedSlide } from '../../../components/AnimatedFade';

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
        <View style={styles.header}>
          <Text style={styles.greeting}>Welcome back! 👋</Text>
          <Text style={styles.username}>{profile?.username}</Text>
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
          <Text style={styles.sectionTitle}>Quick Actions</Text>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(app)/create-story')}
          >
            <Text style={styles.actionIcon}>✍️</Text>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Create Story</Text>
              <Text style={styles.actionDesc}>Start a new collaborative story</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(app)/(tabs)/stories')}
          >
            <Text style={styles.actionIcon}>📖</Text>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Browse Stories</Text>
              <Text style={styles.actionDesc}>Join open stories and vote</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(app)/(tabs)/profile')}
          >
            <Text style={styles.actionIcon}>👤</Text>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>View Profile</Text>
              <Text style={styles.actionDesc}>Manage your account</Text>
            </View>
          </TouchableOpacity>
        </View>
      </AnimatedSlide>

      <AnimatedSlide from="bottom" duration={500} delay={600}>
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>How It Works</Text>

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
    backgroundColor: '#f9fafb',
  },
  header: {
    padding: 24,
    paddingTop: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  greeting: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  username: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  heroSection: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    backgroundColor: '#3b82f6',
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 16,
    fontWeight: '500',
  },
  heroDescription: {
    fontSize: 14,
    color: '#fff',
    lineHeight: 20,
    opacity: 0.95,
  },
  quickActions: {
    padding: 24,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#1f2937',
  },
  actionCard: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  actionIcon: {
    fontSize: 28,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  actionDesc: {
    fontSize: 12,
    color: '#6b7280',
  },
  infoSection: {
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  step: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12,
  },
  stepNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  stepContent: {
    flex: 1,
    justifyContent: 'center',
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  stepDesc: {
    fontSize: 12,
    color: '#6b7280',
  },
});
