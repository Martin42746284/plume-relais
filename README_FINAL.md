# Plume Relais 📖✨

A collaborative storytelling mobile application where users create, contribute, and vote on the best story continuations in real-time.

## Features

### Core Functionality
- 🔐 **Authentication** - Email/password registration and login with persistent sessions
- 📖 **Story Management** - Create, browse, and join stories with customizable settings
- ✍️ **Contributions** - Submit paragraphs to contribute to ongoing stories
- 🗳️ **Voting System** - Vote for preferred continuations with live vote counting
- ⏰ **Real-time Updates** - See contributions and votes update instantly via Supabase
- 🎯 **Turn Management** - Automated turn progression with countdown timers
- 👁️ **Blind Mode** - Optional blind relay mode where contributors only see recent paragraphs

### Advanced Features
- 💬 **Comments** - Add comments to completed stories
- 😊 **Reactions** - React with emoji (❤️, 👏, 😂, 🤔, 😍)
- 📤 **Sharing** - Share stories via standard share dialog
- 🔔 **Notifications** - Get notified of turns, votes, and completions
- 🎨 **Animations** - Smooth fade, slide, and scale animations
- 📱 **Responsive Design** - Works seamlessly on iOS and Android

## Tech Stack

- **Framework**: React Native with Expo
- **State Management**: Zustand
- **Backend**: Supabase (PostgreSQL + Auth + Realtime)
- **Navigation**: Expo Router
- **Animations**: React Native Animated
- **Notifications**: Expo Notifications

## Quick Start

### Prerequisites
- Node.js 18+
- Expo CLI
- Supabase account

### Installation

```bash
# 1. Clone repository
git clone <repo-url>
cd plume-relais

# 2. Install dependencies
npm install

# 3. Create .env.local
cp .env.example .env.local
# Edit with your Supabase credentials

# 4. Setup Supabase
# - Create project at supabase.com
# - Run schema.sql in SQL Editor
# - Enable Realtime for required tables

# 5. Start development server
npm start

# 6. Open in Expo Go or emulator
# - Press 'i' for iOS
# - Press 'a' for Android
# - Press 'w' for web
```

## Project Structure

```
src/
├── app/                 # Expo Router pages
├── store/              # Zustand state management
├── hooks/              # Custom React hooks
├── components/         # Reusable UI components
└── utils/              # Helper functions and services

supabase/
└── schema.sql          # Database schema

docs/
├── SETUP.md           # Setup instructions
├── IMPLEMENTATION.md  # Architecture details
└── README.md          # This file
```

## User Flows

### 1. Create a Story
```
1. User taps "Create Story" button
2. Fill in story title, opening paragraph, and settings
3. Choose display mode (Full or Blind)
4. Set max contributions and turn duration
5. Story created, Turn 1 begins
6. Participants can now contribute
```

### 2. Contribute & Vote
```
1. User joins an active story
2. Can view story content (based on display mode)
3. Submits a paragraph contribution
4. Waits for others to contribute
5. When voting opens, votes for favorite continuation
6. Winner becomes official (canon) and story continues
```

### 3. Read Completed Story
```
1. Story reaches max contributions
2. Status changes to "completed"
3. Users can read full story end-to-end
4. Add reactions and comments
5. Share story with others
```

## API Integration

### Supabase Real-time
- Subscriptions on `contributions`, `turns`, `votes`, `reactions`
- Auto-updates UI when changes occur
- No polling required

### Authentication
- Email/password signup and login
- Session persistence with AsyncStorage
- Automatic token refresh

### Database Operations
- CRUD operations on stories, contributions, votes
- Row-level security for privacy
- Automatic timestamp handling

## Configuration

### Environment Variables
```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_KEY=your_anon_key
```

### Story Settings
- **Turn Duration**: Time in seconds for each contribution round (default: 3600s = 1 hour)
- **Max Contributions**: Total paragraphs before story completes (default: 10)
- **Display Mode**: 
  - `full` - Users see entire story
  - `blind` - Users only see last 2 paragraphs until they contribute
- **Visibility**:
  - `public` - Anyone can join
  - `private` - Invite-only

## Performance Optimizations

- Real-time subscriptions only for relevant data
- Lazy loading of story lists
- Component memoization to prevent re-renders
- Efficient state updates with Zustand
- Native animated components for smooth UI

## Testing

### Manual Testing Checklist
- [ ] Auth: signup, login, logout
- [ ] Stories: create, list, filter, join
- [ ] Contributions: submit paragraphs
- [ ] Voting: vote, see live counts
- [ ] Real-time: watch updates appear live
- [ ] Notifications: receive alerts
- [ ] Blind mode: verify visibility rules
- [ ] Completed: read, react, comment, share
- [ ] iOS & Android: test on both platforms

### Testing Tools
- Expo Go for quick device testing
- iOS Simulator for iOS testing
- Android Emulator for Android testing
- Chrome DevTools for web debugging

## Known Limitations

1. Turn auto-close uses periodic sync (not instant push)
2. Images/file attachments not yet implemented
3. No offline mode
4. Limited to 100 stories per view (pagination needed)
5. No search functionality yet

## Future Enhancements

- [ ] Push notifications (true backend notifications)
- [ ] User reputation system with leaderboards
- [ ] Story recommendations algorithm
- [ ] Rich text editor (markdown support)
- [ ] Image uploads for story covers
- [ ] Private messaging between users
- [ ] Story branching visualization
- [ ] Advanced filtering and search
- [ ] Dark mode support
- [ ] Multiple languages (i18n)

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Bug Reports & Issues

Please report bugs and request features via GitHub Issues:
- Provide clear description
- Steps to reproduce
- Expected vs actual behavior
- Screenshots if applicable
- Device/OS info

## Documentation

- **[SETUP.md](./SETUP.md)** - Initial setup and configuration
- **[IMPLEMENTATION.md](./IMPLEMENTATION.md)** - Architecture and technical details
- **[Supabase Docs](https://supabase.com/docs)** - Backend documentation
- **[Expo Docs](https://docs.expo.dev)** - Framework documentation

## Performance Metrics

### Target Metrics
- Story list load: < 2 seconds
- Contribution submit: < 500ms
- Real-time update: < 1 second
- Vote count update: < 500ms
- App startup: < 3 seconds

### Monitoring
Track via:
- Supabase project dashboard
- Error logs in Expo
- Manual performance testing

## Security Considerations

✅ Implemented:
- Row-level security policies
- Password hashing (Supabase)
- Email validation
- Input validation and sanitization
- Secure session management

🔒 Best Practices:
- Never commit `.env` files
- Rotate credentials periodically
- Use HTTPS only
- Implement rate limiting
- Regular security audits

## License

MIT License - See LICENSE file for details

## Support & Contact

- 📧 Email: support@plumerelais.app
- 🐛 Issues: GitHub Issues
- 💬 Discussions: GitHub Discussions

## Acknowledgments

Built with:
- [Expo](https://expo.dev) - React Native framework
- [Supabase](https://supabase.com) - Backend-as-a-Service
- [Zustand](https://github.com/pmndrs/zustand) - State management
- Community feedback and inspiration

---

**Plume Relais** - Where stories are written together. ✍️📖
