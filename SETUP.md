# Plume Relais - Setup & Configuration Guide

## Prerequisites

- Node.js 18+ and npm
- Expo CLI (`npm install -g expo-cli`)
- Supabase account (https://supabase.com)
- iOS Simulator or Android Emulator (optional for testing)
- Expo Go app on physical device (optional)

## Initial Setup

### 1. Clone and Install Dependencies

```bash
git clone <your-repo-url>
cd plume-relais
npm install
```

### 2. Supabase Configuration

#### Create Supabase Project
1. Go to https://supabase.com and create a new project
2. Note your `Project URL` and `Anon Key`

#### Run Database Schema
1. In Supabase dashboard, go to SQL Editor
2. Click "New query"
3. Paste contents from `supabase/schema.sql`
4. Click "Run"

#### Enable Realtime
1. In Supabase dashboard, go to Database > Replication
2. Enable replication for:
   - `contributions`
   - `turns`
   - `votes`
   - `stories`

#### Configure Auth
1. Go to Authentication > Providers
2. Email/Password is enabled by default ✓
3. (Optional) Enable OAuth providers if desired

### 3. Environment Variables

Create `.env.local` in project root:

```env
EXPO_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=your_anon_key_here
```

Replace with your actual Supabase credentials.

### 4. Run Development Server

```bash
npm start
```

Choose platform:
- `i` - iOS Simulator
- `a` - Android Emulator
- `w` - Web browser
- `j` - Expo Go on physical device

## Supabase Schema Details

### Tables Created

#### profiles
```sql
- id (UUID, FK to auth.users)
- email (Text)
- username (Text, Unique)
- avatar_url (Text, optional)
- created_at, updated_at (Timestamp)
```

#### stories
```sql
- id (UUID, Primary Key)
- creator_id (UUID, FK to profiles)
- title, opening_paragraph (Text)
- visibility (public/private)
- max_contributions (Int)
- turn_duration (Int, seconds)
- display_mode (full/blind)
- status (active/completed)
- cover_image_url (optional)
- created_at, updated_at (Timestamp)
```

#### story_participants
```sql
- id (UUID)
- story_id (FK to stories)
- user_id (FK to profiles)
- joined_at (Timestamp)
- Unique: (story_id, user_id)
```

#### turns
```sql
- id (UUID)
- story_id (FK to stories)
- turn_number (Int)
- status (open/closed)
- creator_id (FK to profiles)
- winning_contribution_id (FK to contributions)
- created_at, closed_at (Timestamp)
- Unique: (story_id, turn_number)
```

#### contributions
```sql
- id (UUID)
- turn_id (FK to turns)
- story_id (FK to stories)
- user_id (FK to profiles)
- text (Text)
- vote_count (Int, default 0)
- is_canon (Boolean, default false)
- created_at (Timestamp)
```

#### votes
```sql
- id (UUID)
- turn_id (FK to turns)
- contribution_id (FK to contributions)
- user_id (FK to profiles)
- created_at (Timestamp)
- Unique: (turn_id, user_id)
```

#### reactions
```sql
- id (UUID)
- story_id (FK to stories)
- user_id (FK to profiles)
- reaction_type (Text)
- created_at (Timestamp)
- Unique: (story_id, user_id, reaction_type)
```

#### comments
```sql
- id (UUID)
- story_id (FK to stories)
- user_id (FK to profiles)
- text (Text)
- created_at (Timestamp)
```

#### user_badges
```sql
- id (UUID)
- user_id (FK to profiles)
- badge_type (Text)
- count (Int)
- created_at (Timestamp)
- Unique: (user_id, badge_type)
```

## RLS Policies

All tables have Row-Level Security enabled:

- **Public stories** - visible to everyone
- **Private stories** - visible only to creator and participants
- **Contributions** - visible based on story visibility and display mode
- **Votes** - only users in a story can vote
- **Comments/Reactions** - only on completed public stories

## Database Migrations

If you need to modify the schema:

1. In Supabase SQL Editor, write your migration
2. Test thoroughly
3. Document changes
4. Commit changes to git

Example migration:
```sql
ALTER TABLE stories ADD COLUMN description TEXT;
ALTER TABLE stories ADD CONSTRAINT description_not_empty 
  CHECK (char_length(description) > 0);
```

## Testing on Device

### iOS (Simulator)
```bash
npm run ios
```

### Android (Emulator)
```bash
npm run android
```

### Physical Device (Expo Go)
1. Install Expo Go from App Store or Play Store
2. Run `npm start`
3. Scan QR code with Expo Go
4. App launches on device

## Troubleshooting

### "Supabase URL not found"
- Check `.env.local` exists with correct values
- Restart dev server after changing env vars

### "Cannot find module" errors
```bash
npm install
npm start --clear
```

### Connection timeouts
- Check internet connection
- Verify Supabase project is active
- Check Supabase URL is correct

### Auth errors
- Verify email/password validation rules
- Check RLS policies allow user to access data
- Ensure profiles table has correct constraints

### Real-time updates not working
1. Verify Realtime is enabled in Supabase
2. Check that you're subscribed to correct table
3. Try refreshing the app

## Performance Tips

1. **Disable dev mode** - Set `__DEV__ = false` in app.json for production
2. **Lazy load images** - Use Expo Image with lazy loading
3. **Pagination** - Load stories in batches, not all at once
4. **Debounce inputs** - Delay search/filter queries
5. **Memoization** - Use React.memo for expensive components

## Security Checklist

- [ ] Never commit `.env` files
- [ ] Use `.env.local` for local development
- [ ] Rotate Supabase keys periodically
- [ ] Enable HTTPS only
- [ ] Validate all user inputs
- [ ] Implement rate limiting (server-side)
- [ ] Use secure password hashing (Supabase handles this)
- [ ] Implement JWT token refresh
- [ ] Test RLS policies

## Deployment

### Build for Production
```bash
expo build:ios
# or
expo build:android
```

### Configure EAS Build
```bash
eas build:configure
eas build --platform ios
eas build --platform android
```

### Environment Variables in Production
1. Set in Supabase project settings
2. Or in EAS secrets
3. Never hardcode credentials

### Release Process
1. Bump version in `package.json`
2. Create git tag
3. Build for all platforms
4. Test on staging
5. Submit to App Stores

## Monitoring

### Supabase Monitoring
- Database performance metrics
- Real-time subscription usage
- Authentication logs
- Storage metrics

### Error Tracking (Optional)
- Setup Sentry for crash reports
- Monitor API response times
- Track user analytics

## Resources

- [Expo Documentation](https://docs.expo.dev)
- [Supabase Docs](https://supabase.com/docs)
- [React Native Docs](https://reactnative.dev/docs/getting-started)
- [Zustand Docs](https://github.com/pmndrs/zustand)

## Support

For issues:
1. Check error logs in terminal
2. Look at Supabase project logs
3. Search GitHub issues
4. Ask in Expo Slack community
