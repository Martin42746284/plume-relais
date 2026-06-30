-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Stories table
CREATE TABLE stories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  opening_paragraph TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  max_contributions INT DEFAULT 10,
  turn_duration INT DEFAULT 3600, -- in seconds, calculated as total_duration / 3
  total_duration INT DEFAULT 86400, -- in seconds, story total duration
  display_mode TEXT NOT NULL DEFAULT 'full' CHECK (display_mode IN ('full', 'blind')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  cover_image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Story participants
CREATE TABLE story_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(story_id, user_id)
);

-- Turns (rounds of voting)
CREATE TABLE turns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  turn_number INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  winning_contribution_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  closed_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(story_id, turn_number)
);

-- Contributions (story paragraphs submitted)
CREATE TABLE contributions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  turn_id UUID NOT NULL REFERENCES turns(id) ON DELETE CASCADE,
  story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  vote_count INT DEFAULT 0,
  is_canon BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Votes
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  turn_id UUID NOT NULL REFERENCES turns(id) ON DELETE CASCADE,
  contribution_id UUID NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(turn_id, user_id) -- One vote per user per turn
);

-- Reactions on completed stories
CREATE TABLE reactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reaction_type TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(story_id, user_id, reaction_type)
);

-- Comments on completed stories
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User reputation/badges
CREATE TABLE user_badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  badge_type TEXT NOT NULL,
  count INT DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, badge_type)
);

-- Create indexes
CREATE INDEX idx_stories_creator ON stories(creator_id);
CREATE INDEX idx_stories_status ON stories(status);
CREATE INDEX idx_stories_visibility ON stories(visibility);
CREATE INDEX idx_story_participants_user ON story_participants(user_id);
CREATE INDEX idx_story_participants_story ON story_participants(story_id);
CREATE INDEX idx_turns_story ON turns(story_id);
CREATE INDEX idx_contributions_turn ON contributions(turn_id);
CREATE INDEX idx_contributions_user ON contributions(user_id);
CREATE INDEX idx_votes_user ON votes(user_id);
CREATE INDEX idx_votes_turn ON votes(turn_id);
CREATE INDEX idx_reactions_user ON reactions(user_id);
CREATE INDEX idx_comments_user ON comments(user_id);

-- Enable RLS (Row Level Security)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE story_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE turns ENABLE ROW LEVEL SECURITY;
ALTER TABLE contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Profiles are viewable by everyone" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for stories
CREATE POLICY "Public stories are viewable by everyone" ON stories
  FOR SELECT USING (visibility = 'public' OR creator_id = auth.uid());

CREATE POLICY "Users can see private stories they're part of" ON stories
  FOR SELECT USING (
    visibility = 'public' OR
    creator_id = auth.uid() OR
    id IN (
      SELECT story_id FROM story_participants
      WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for story_participants
CREATE POLICY "Participants are viewable by story members" ON story_participants
  FOR SELECT USING (
    user_id = auth.uid() OR
    story_id IN (
      SELECT id FROM stories WHERE creator_id = auth.uid()
    )
  );

-- RLS Policies for turns
CREATE POLICY "Turns are viewable by story members" ON turns
  FOR SELECT USING (
    story_id IN (
      SELECT id FROM stories WHERE visibility = 'public'
      OR creator_id = auth.uid()
      OR id IN (
        SELECT story_id FROM story_participants
        WHERE user_id = auth.uid()
      )
    )
  );

-- RLS Policies for contributions
CREATE POLICY "Contributions are viewable by story members" ON contributions
  FOR SELECT USING (
    story_id IN (
      SELECT id FROM stories WHERE visibility = 'public'
      OR creator_id = auth.uid()
      OR id IN (
        SELECT story_id FROM story_participants
        WHERE user_id = auth.uid()
      )
    )
  );
