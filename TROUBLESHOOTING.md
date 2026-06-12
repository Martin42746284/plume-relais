# Plume Relais - Troubleshooting Guide

## Import Path Issues

### "Unable to resolve module" Errors

**Problem**: You see errors like:
```
Unable to resolve module ../../../../utils/supabase
```

**Solution**: This usually means the import path is incorrect. Use barrel exports to simplify imports:

**Before (❌ Old way):**
```typescript
import { supabase } from '../../../utils/supabase';
```

**After (✅ New way):**
```typescript
import { supabase } from '../utils';
```

### Path Cheat Sheet

**From src/store/ files:**
```typescript
import { supabase } from '../utils/supabase';
// Or use barrel export:
import { supabase } from '../utils';
```

**From src/hooks/ files:**
```typescript
import { supabase } from '../utils/supabase';
// Or use barrel export:
import { supabase } from '../utils';
```

**From src/app/ files:**
```typescript
// Adjust based on depth, e.g., from src/app/(app)/(tabs)/index.tsx:
import { useAuthStore } from '../../../store';
// Or specific import:
import { useAuthStore } from '../../../store/authStore';
```

## File Structure

```
src/
├── app/                    # Expo Router pages
├── store/                  # Zustand stores
│   └── index.ts           # Barrel export (NEW!)
├── hooks/                  # Custom hooks
│   └── index.ts           # Barrel export (NEW!)
├── components/             # React components
│   └── index.ts           # Barrel export
└── utils/                  # Utilities
    ├── supabase.ts        # Supabase client (MOVED HERE!)
    ├── notifications.ts
    ├── visibilityRules.ts
    ├── turnManagement.ts
    ├── errors.ts
    ├── validation.ts
    └── index.ts           # Barrel export (NEW!)
```

## Common Issues & Solutions

### 1. Module Resolution Error

**Error:**
```
Unable to resolve module
```

**Causes:**
- Incorrect relative paths
- Missing barrel exports
- File doesn't exist

**Fix:**
```bash
# Clear cache and restart
npm start --clear

# Or use yarn/expo
expo start --clear
```

### 2. Supabase Connection Error

**Error:**
```
Cannot read property 'from' of undefined
```

**Cause:** Supabase client not initialized properly

**Fix:**
1. Check `.env.local` exists with valid credentials:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=your_url
   EXPO_PUBLIC_SUPABASE_KEY=your_key
   ```

2. Verify `src/utils/supabase.ts` exists:
   ```bash
   ls src/utils/supabase.ts
   ```

3. Restart dev server

### 3. Import Not Found

**Error:**
```
Cannot find module '../utils/supabase'
```

**Fix:**
1. Verify file exists: `src/utils/supabase.ts`
2. Check path is relative to importing file
3. Use barrel exports for cleaner paths

### 4. Barrel Export Issues

If you see errors with barrel exports, ensure the index.ts file exists:

```bash
# Check if barrel exports exist
ls src/store/index.ts
ls src/hooks/index.ts
ls src/utils/index.ts
ls src/components/index.ts
```

## Quick Fixes

### Clear Everything and Start Fresh
```bash
npm start --clear
```

### Reset Module Cache
```bash
# Kill the dev server
# Delete node_modules (optional)
# Reinstall
npm install

# Restart
npm start --clear
```

### Check File Exists
```bash
# Verify critical files
ls src/utils/supabase.ts
ls src/store/authStore.ts
ls src/hooks/useRealtimeSubscription.ts
```

## Import Guidelines

### ✅ DO Use:

1. **Barrel Exports (Preferred):**
   ```typescript
   import { useAuthStore } from '@store';
   import { supabase } from '@utils';
   import { TurnTimer } from '@components';
   ```

2. **Relative Paths from Same Directory:**
   ```typescript
   // In store/authStore.ts importing from store/index.ts
   export * from './authStore';
   ```

3. **Short Relative Paths:**
   ```typescript
   import { supabase } from '../utils';
   ```

### ❌ DON'T Use:

1. **Too Many Levels:**
   ```typescript
   // ❌ Bad
   import { supabase } from '../../../../utils/supabase';
   
   // ✅ Better
   import { supabase } from '../utils';
   ```

2. **Inconsistent Paths:**
   ```typescript
   // ❌ Avoid mixing these:
   import { something } from '../../utils/supabase';
   import { something } from '../utils';
   ```

3. **Absolute Paths (unless configured):**
   ```typescript
   // ❌ Won't work unless tsconfig configured
   import { supabase } from 'src/utils/supabase';
   ```

## TypeScript & Path Aliases

To use cleaner imports like `@store`, `@utils`, etc., configure `tsconfig.json`:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@store": ["src/store/index.ts"],
      "@hooks": ["src/hooks/index.ts"],
      "@utils": ["src/utils/index.ts"],
      "@components": ["src/components/index.ts"]
    }
  }
}
```

Then use:
```typescript
import { useAuthStore } from '@store';
import { supabase } from '@utils';
```

## Verification Checklist

- [ ] `.env.local` exists with Supabase credentials
- [ ] `src/utils/supabase.ts` exists
- [ ] All barrel export index files exist:
  - `src/store/index.ts`
  - `src/hooks/index.ts`
  - `src/utils/index.ts`
  - `src/components/index.ts`
- [ ] No import paths with more than 3 `../`
- [ ] All imports use barrel exports where possible
- [ ] Dev server cleared with `npm start --clear`

## Getting Help

If issues persist:

1. **Check the error message carefully** - it usually tells you what's wrong
2. **Verify file exists** at the path
3. **Clear cache**: `npm start --clear`
4. **Check relative paths** using the cheat sheet above
5. **Use barrel exports** for cleaner imports

## Report Issues

If you find bugs or issues:
1. Document the error
2. List steps to reproduce
3. Include file paths involved
4. Check that `.env.local` is configured
5. Verify files exist in expected locations
