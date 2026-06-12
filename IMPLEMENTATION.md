# Plume Relais - Implementation Guide

## Overview

Plume Relais is a collaborative storytelling application built with React Native, Expo, and Supabase. Users can create stories, contribute paragraphs, and vote on the best continuations in real-time.

## Project Structure

```
src/
├── app/                          # Expo Router pages
│   ├── _layout.tsx              # Root layout with auth routing
│   ├── index.tsx                # Splash/entry point
│   ├── (auth)/                  # Authentication group
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── _layout.tsx
│   └── (app)/                   # App screens group
│       ├── (tabs)/              # Tab navigation
│       │   ├── index.tsx        # Home screen
│       │   ├── stories.tsx      # Stories list with tabs
│       │   ├── profile.tsx      # User profile
│       │   └── _layout.tsx
│       ├── create-story.tsx     # Create new story
│       ├── story/               # Story screens
│       │   ├── [id].tsx         # Story detail
│       │   ├── [id]/contribute.tsx
│       │   ├── [id]/vote.tsx
│       │   ├── [id]/read.tsx    # Read completed story
│       │   └── _layout.tsx
│       └── _layout.tsx
│
├── store/                        # Zustand state management
│   ├── authStore.ts            # Authentication state
│   ├── storyStore.ts           # Stories CRUD
│   ├── contributionStore.ts    # Contributions & voting
│   └── toastStore.ts           # Toast notifications
│
├── hooks/                        # Custom React hooks
│   ├── useRealtimeSubscription.ts  # Supabase realtime
│   ├── useTurnTimer.ts            # Turn countdown
│   └── useTurnSync.ts             # Auto-close turns
│
├── components/                   # Reusable components
│   ├── TurnTimer.tsx           # Timer display
│   ├── ContributionStats.tsx   # Stats display
│   └── Toast.tsx               # Toast notifications
│
└── utils/                        # Utility functions
    ├── supabase.ts             # Supabase client
    ├── visibilityRules.ts      # Story visibility logic
    └── turnManagement.ts       # Turn lifecycle
```

## Key Features

### Week 1-2: Foundations & Core Functionality

#### 1. Authentication
- Email/password signup and login
- Session persistence with AsyncStorage
- User profile creation with username and avatar
- Logout functionality

**Files:** `authStore.ts`, `(auth)/login.tsx`, `(auth)/register.tsx`

#### 2. Story Management
- Create stories with title, opening paragraph, settings
- List stories with filtering (My Stories, Open, Completed)
- Join open stories
- Story settings: visibility (public/private), display mode (full/blind), max contributions, turn duration

**Files:** `storyStore.ts`, `(app)/(tabs)/stories.tsx`, `create-story.tsx`, `story/[id].tsx`

#### 3. Contribution System
- Submit paragraphs to contribute to stories
- View pending contributions
- Display story content with proper formatting

**Files:** `story/[id]/contribute.tsx`, `contributionStore.ts`

#### 4. Voting System
- Vote for preferred contributions
- Live vote count updates
- Prevent users from voting for their own contributions
- One vote per user per turn

**Files:** `story/[id]/vote.tsx`, `useRealtimeSubscription.ts`

### Week 3: Real-time & Advanced Features

#### 1. Supabase Real-time Subscriptions
- Live updates for contributions
- Live updates for votes
- Auto-refresh when new data arrives
- Automatic unsubscribe on unmount

**Files:** `hooks/useRealtimeSubscription.ts`

#### 2. Turn Management
- Automatic turn creation
- Turn timer with countdown (HH:MM format)
- Auto-close turns based on duration
- Winner selection (highest voted contribution)
- Next turn creation automation

**Files:** `components/TurnTimer.tsx`, `hooks/useTurnTimer.ts`, `utils/turnManagement.ts`

#### 3. Visibility Rules
- Full mode: all users see complete story
- Blind mode: users only see last N paragraphs until they contribute
- Prevent reading full story in blind mode before contribution

**Files:** `utils/visibilityRules.ts`, `story/[id].tsx`

#### 4. Real-time UI Components
- Turn timer with warning states
- Contribution stats display
- Live vote counts
- Participant tracking

**Files:** `components/TurnTimer.tsx`, `components/ContributionStats.tsx`

#### 5. Completed Story Features
- Read completed stories end-to-end
- Reactions (❤️, 👏, 😂, 🤔, 😍)
- Comments section
- Share functionality
- View story authors

**Files:** `story/[id]/read.tsx`

## Database Schema

### Tables

- **profiles** - User profiles with username, email, avatar
- **stories** - Story metadata, creator, settings, status
- **story_participants** - Users who joined a story
- **turns** - Story rounds with status, voting period
- **contributions** - Paragraphs submitted by users
- **votes** - User votes on contributions
- **reactions** - Emoji reactions on completed stories
- **comments** - User comments on completed stories
- **user_badges** - User reputation system

### Security (RLS)

- Users can only see public stories or private stories they're members of
- Row-level security prevents unauthorized access
- Vote uniqueness enforced by database constraints
- Contribution visibility based on story display mode

## API Integration

### Supabase Features Used

1. **Auth** - Built-in authentication
2. **Database** - PostgreSQL for all data
3. **Realtime** - PostgreSQL changes subscription
4. **Storage** (optional) - For story cover images

### Key Queries

```typescript
// Fetch active turn
FROM turns WHERE story_id = ? AND status = 'open'

// Get contributions with live vote counts
FROM contributions WHERE turn_id = ?
ORDER BY vote_count DESC

// Subscribe to new votes
ON 'postgres_changes' WHERE turn_id = ?

// Auto-close turn
UPDATE turns SET status = 'closed' WHERE id = ?
```

## State Management (Zustand)

### authStore
- `user` - Authenticated user
- `profile` - User profile
- `signUp/signIn/signOut` - Auth methods
- `checkSession` - Restore session on app load

### storyStore
- `stories` - All public stories
- `myStories/openStories/completedStories` - Filtered lists
- `currentStory` - Story being viewed
- `createStory/joinStory` - Story actions

### contributionStore
- `currentTurn` - Active turn
- `contributions` - Turn contributions
- `userContributionId` - User's contribution in turn
- `userVote` - User's vote in turn
- `submitContribution/submitVote` - Submission methods

### toastStore
- `toasts` - Active toast notifications
- `addToast/removeToast` - Toast management

## Hooks

### useRealtimeSubscription
Subscribes to PostgreSQL changes in real-time
```typescript
useRealtimeSubscription(
  'contributions',
  'turn_id=eq.123',
  onInsert,
  onUpdate,
  onDelete
)
```

### useTurnTimer
Manages turn countdown timer
```typescript
const { timeRemaining, isTimeUp, formattedTime } = useTurnTimer(
  createdAt,
  duration
)
```

### useTurnSync
Periodically checks and closes expired turns
```typescript
useTurnSync(enabled, intervalMs)
```

## UI Components

### TurnTimer
Displays countdown with color states:
- Blue: Normal
- Yellow: Warning (< 5 min)
- Red: Time up

### ContributionStats
Shows: Contributions count, Votes cast, Participants

### Toast
Auto-dismissing notifications with types: success, error, info

## User Flows

### Create & Contribute
1. User creates story with settings
2. Story enters Turn 1
3. Participants submit contributions
4. Community votes
5. Winner becomes canon
6. Next turn begins

### Blind Relay Mode
1. Contributors can't see full story
2. See only last 2 paragraphs preview
3. After submission, can see full story
4. Can vote on all proposals

### Story Completion
1. Max contributions reached
2. Story status = 'completed'
3. Users can read end-to-end
4. Add reactions and comments
5. Share completed story

## Environment Variables

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_KEY=your_supabase_anon_key
```

## Performance Optimizations

1. **Selective Realtime** - Only subscribe to relevant tables
2. **Lazy Loading** - Load stories on-demand
3. **Optimistic Updates** - Show UI before server response
4. **Turn Sync** - Periodic checks instead of continuous polling
5. **Component Memoization** - Prevent unnecessary re-renders

## Future Enhancements

### Week 4+
- [ ] Push notifications (turn start, voting open, story complete)
- [ ] User reputation badges
- [ ] Story recommendations algorithm
- [ ] Private story invitations
- [ ] Rich text editor (markdown support)
- [ ] Story branching visualization
- [ ] Search and filtering
- [ ] Follow system
- [ ] Direct messaging
- [ ] Leaderboards

## Testing Checklist

- [ ] Auth flow (signup, login, logout)
- [ ] Story creation and listing
- [ ] Join story functionality
- [ ] Contribution submission
- [ ] Voting (can't vote own, one vote per turn)
- [ ] Real-time updates (new votes appear live)
- [ ] Turn timer countdown
- [ ] Blind mode visibility rules
- [ ] Turn auto-close
- [ ] Story completion
- [ ] Comments on completed stories
- [ ] Reactions
- [ ] Share functionality
- [ ] iOS & Android (Expo Go)

## Known Limitations

1. Turn auto-close requires periodic sync (not push-based)
2. Images/attachments not yet implemented
3. No offline support
4. No search indexing
5. Limited to text-based contributions
