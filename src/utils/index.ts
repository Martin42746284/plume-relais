// Supabase client
export { supabase } from './supabase';

// Notifications
export {
  initializeNotifications,
  sendLocalNotification,
  notifyTurnStarted,
  notifyVotingOpen,
  notifyStoryComplete,
  notifyNewVote,
} from './notifications';

// Visibility rules
export {
  canViewStoryContent,
  canViewContributions,
  canContribute,
  formatBlindStoryPreview,
} from './visibilityRules';

// Turn management
export {
  checkAndCloseTurns,
  closeTurn,
  shouldCreateNextTurn,
} from './turnManagement';

// Error handling
export {
  getErrorMessage,
  handleAuthError,
  handleNetworkError,
  handleDatabaseError,
  createApiError,
  isNetworkError,
  isAuthError,
  isDatabaseError,
} from './errors';

// Validation
export {
  validateEmail,
  validatePassword,
  validateUsername,
  validateStoryTitle,
  validateParagraph,
  validateComment,
} from './validation';
