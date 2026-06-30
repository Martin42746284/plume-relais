import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStoryStore } from '../../../../store/storyStore';
import { useAuthStore } from '../../../../store/authStore';
import { useInvitationStore } from '../../../../store/invitationStore';
import { useToastStore } from '../../../../store/toastStore';
import { Button } from '../../../../components/Button';
import { colors, spacing, borderRadius, typography, shadows } from '../../../../styles/theme';

export default function InviteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentStory } = useStoryStore();
  const { invitations, loading, fetchStoryInvitations, sendInvitation, revokeInvitation } =
    useInvitationStore();
  const { addToast } = useToastStore();

  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (id) {
      fetchStoryInvitations(id);
    }
  }, [id]);

  const isCreator = user?.id === currentStory?.creator_id;

  if (!isCreator) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Only the story creator can invite people</Text>
      </View>
    );
  }

  const handleSendInvite = async () => {
    if (!email.trim()) {
      addToast('Please enter an email address', 'error');
      return;
    }

    if (!id) return;

    setSending(true);
    try {
      await sendInvitation(id, email.trim());
      setEmail('');
      addToast('Invitation sent!', 'success');
      fetchStoryInvitations(id);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send invitation';
      addToast(message, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleRevoke = async (invitationId: string) => {
    if (!id) return;
    try {
      await revokeInvitation(invitationId);
      addToast('Invitation revoked', 'success');
      fetchStoryInvitations(id);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to revoke invitation';
      addToast(message, 'error');
    }
  };

  const pendingInvites = invitations.filter((inv) => inv.status === 'pending');

  return (
    <View style={styles.container}>
      <View style={[styles.header, shadows.sm]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Invite People</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Send an Invitation</Text>
          <Text style={styles.sectionDescription}>
            Invite people to join this private story by email
          </Text>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.emailInput}
              placeholder="Enter email address"
              value={email}
              onChangeText={setEmail}
              placeholderTextColor={colors.neutral[400]}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!sending && !loading}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                (sending || loading) && styles.sendButtonDisabled,
              ]}
              onPress={handleSendInvite}
              disabled={sending || loading}
            >
              {sending ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.sendButtonText}>Send</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {pendingInvites.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Invitations en attente</Text>
            <FlatList
              data={pendingInvites}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <View style={styles.inviteItem}>
                  <View style={styles.inviteInfo}>
                    <Text style={styles.inviteEmail}>{item.invited_email}</Text>
                    <Text style={styles.inviteDate}>
                      Sent {new Date(item.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.revokeButton}
                    onPress={() => handleRevoke(item.id)}
                  >
                    <Text style={styles.revokeButtonText}>Revoke</Text>
                  </TouchableOpacity>
                </View>
              )}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral[50],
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
  backButton: {
    fontSize: typography.fontSize.base,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  title: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing['3xl'],
  },
  sectionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.neutral[900],
    marginBottom: spacing.sm,
  },
  sectionDescription: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[500],
    marginBottom: spacing.lg,
  },
  inputContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  emailInput: {
    flex: 1,
    backgroundColor: colors.neutral.white,
    borderWidth: 1,
    borderColor: colors.neutral[300],
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.fontSize.base,
    color: colors.neutral[900],
  },
  sendButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  sendButtonText: {
    color: colors.neutral.white,
    fontWeight: typography.fontWeight.semibold,
  },
  inviteItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  inviteInfo: {
    flex: 1,
  },
  inviteEmail: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.neutral[900],
    marginBottom: spacing.xs,
  },
  inviteDate: {
    fontSize: typography.fontSize.xs,
    color: colors.neutral[400],
  },
  revokeButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.neutral[200],
    borderRadius: borderRadius.md,
  },
  revokeButtonText: {
    fontSize: typography.fontSize.sm,
    color: colors.neutral[700],
    fontWeight: typography.fontWeight.semibold,
  },
  errorText: {
    fontSize: typography.fontSize.base,
    color: colors.danger,
    padding: spacing.lg,
    textAlign: 'center',
  },
});
