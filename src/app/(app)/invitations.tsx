import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useInvitationStore } from '../../store/invitationStore';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { EmptyState } from '../../components/EmptyState';
import { Button } from '../../components/Button';
import { colors, spacing, borderRadius, typography, shadows } from '../../styles/theme';

export default function InvitationsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { invitations, loading, fetchMyInvitations, acceptInvitation, declineInvitation } =
    useInvitationStore();
  const { addToast } = useToastStore();
  const [accepting, setAccepting] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) {
      fetchMyInvitations(user.id);
    }
  }, [user?.id]);

  const handleAccept = async (invitationId: string) => {
    if (!user?.id) return;
    setAccepting(invitationId);
    try {
      await acceptInvitation(invitationId, user.id);
      addToast('Invitation accepted! You can now access the story.', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to accept invitation';
      addToast(message, 'error');
    } finally {
      setAccepting(null);
    }
  };

  const handleDecline = async (invitationId: string) => {
    try {
      await declineInvitation(invitationId);
      addToast('Invitation declined', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to decline invitation';
      addToast(message, 'error');
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerLoading]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, shadows.sm]}>
        <Text style={styles.title}>Invitations aux histoires</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.closeButton}>✕</Text>
        </TouchableOpacity>
      </View>

      {invitations.length === 0 ? (
        <EmptyState
          icon="📬"
          title="Aucune invitation"
          message="Vous n'avez pas reçu d'invitations aux histoires pour le moment"
        />
      ) : (
        <FlatList
          data={invitations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={[styles.invitationCard, shadows.md]}>
              <View style={styles.cardContent}>
                <Text style={styles.storyTitle}>{item.story?.title || 'Unknown Story'}</Text>
                <Text style={styles.storyAuthor}>
                  by {item.story?.creator?.username || 'Unknown'}
                </Text>
                <Text style={styles.invitationDate}>
                  {new Date(item.created_at).toLocaleDateString()}
                </Text>
              </View>

              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.button, styles.acceptButton]}
                  onPress={() => handleAccept(item.id)}
                  disabled={accepting === item.id}
                >
                  {accepting === item.id ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.acceptButtonText}>Accept</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.button, styles.declineButton]}
                  onPress={() => handleDecline(item.id)}
                  disabled={accepting === item.id}
                >
                  <Text style={styles.declineButtonText}>Decline</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral[50],
  },
  centerLoading: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  title: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
  },
  closeButton: {
    fontSize: typography.fontSize.xl,
    color: colors.neutral[500],
    padding: spacing.sm,
  },
  listContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  invitationCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  cardContent: {
    marginBottom: spacing.lg,
  },
  storyTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  storyAuthor: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
    marginBottom: spacing.xs,
  },
  invitationDate: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[400],
    fontStyle: 'italic',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptButton: {
    backgroundColor: colors.success,
  },
  acceptButtonText: {
    color: colors.neutral.white,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
  },
  declineButton: {
    backgroundColor: colors.neutral[200],
  },
  declineButtonText: {
    color: colors.neutral[700],
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
  },
});
