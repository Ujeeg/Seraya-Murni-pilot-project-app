---
name: mobile-app-development
description: Guides building mobile applications for iOS and Android using React Native, Expo, Flutter, SwiftUI, and Kotlin Jetpack Compose. Covers navigation, offline support, push notifications, app store deployment, responsive layouts, and platform-specific UX. Use when creating phone/tablet apps, cross-platform mobile projects, or converting web apps to mobile.
---

# Mobile App Development

## When to Apply

Use for native or cross-platform apps targeting iOS and Android: consumer apps, field tools, e-commerce, social, productivity, and companion apps.

## Stack Selection

| Need | Default | Alternatives |
|------|---------|--------------|
| Cross-platform JS/TS | Expo (React Native) | Bare React Native |
| Cross-platform Dart | Flutter | — |
| iOS-only, best UX | SwiftUI | UIKit (legacy) |
| Android-only | Jetpack Compose | XML layouts (legacy) |
| Web wrapper | Capacitor | — |

Detect from `app.json`, `pubspec.yaml`, `Package.swift`, or `build.gradle.kts`.

## Project Structure (Expo/React Native)

```
app/ or src/
├── screens/
├── components/
├── navigation/      # React Navigation
├── hooks/
├── services/        # API, storage, notifications
├── store/           # State (Zustand, Redux)
├── types/
└── constants/
```

## Core Workflow

### 1. Requirements
- Target platforms (iOS, Android, both)
- Offline needs, push notifications, camera/GPS/biometrics
- Auth method (email, OAuth, phone OTP)

### 2. Foundation
- Navigation: stack + tab pattern for main flows
- Theme: colors, typography, spacing tokens
- API layer with auth token handling and offline queue

### 3. Platform UX
- **iOS**: bottom tab bar, swipe-back, SF Symbols
- **Android**: Material 3, FAB, system back button
- Safe area insets (`SafeAreaView`, `useSafeAreaInsets`)
- Touch targets ≥ 44×44pt

### 4. Quality Gates
- [ ] Works on small phone (375px) and tablet
- [ ] Loading, empty, error states
- [ ] Offline: graceful degradation or sync queue
- [ ] Deep linking configured
- [ ] App icons + splash screen
- [ ] Tested on real devices, not just simulator

## Navigation (React Navigation)

```typescript
// Root: Auth stack vs Main tabs
const RootNavigator = () => {
  const { user } = useAuth();
  return user ? <MainTabs /> : <AuthStack />;
};
```

- Stack for drill-down flows; tabs for top-level sections (≤5 items)
- Modal for temporary tasks (forms, filters)

## Data & Offline

| Strategy | When |
|----------|------|
| TanStack Query + persist | Cache API responses |
| SQLite (expo-sqlite) | Complex offline data |
| AsyncStorage | Simple key-value |
| WatermelonDB | Large relational offline |

Sync on reconnect; show sync status to user.

## Push Notifications

- **Expo**: `expo-notifications` + EAS
- **Firebase**: FCM for Android, APNs for iOS
- Request permission at meaningful moment, not on first launch

## Performance

- FlatList/SectionList for long lists (never ScrollView + map)
- Memoize expensive components (`React.memo`, `useMemo`)
- Optimize images: correct sizes, caching
- Avoid bridge-heavy operations on JS thread
- Profile with Flipper / React DevTools

## App Store Deployment

### iOS (App Store Connect)
1. Apple Developer account ($99/yr)
2. Build with EAS or Xcode Archive
3. Screenshots (6.7", 6.5", 5.5"), privacy policy URL
4. App Review: no crashes, clear purpose, no placeholder content

### Android (Google Play)
1. Google Play Console ($25 one-time)
2. AAB build (not APK for new apps)
3. Content rating questionnaire, data safety form
4. Staged rollout recommended

## Security

- Store tokens in SecureStore / Keychain, not AsyncStorage
- Certificate pinning for sensitive apps
- Obfuscate API keys (use backend proxy for secrets)
- Validate deep link parameters

## Pair With

- **ui-ux-pro-max**: mobile UI styles, touch UX, app-interface rules
- **database-development**: backend API and data sync design
