import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { SplashScreen } from './screens/SplashScreen';
import { Onboarding } from './screens/Onboarding';
import { HomeScreen } from './screens/HomeScreen';
import { WallpaperDetail } from './screens/WallpaperDetail';
import { RingtoneScreen } from './screens/RingtoneScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ProfileSettingsScreen } from './screens/ProfileSettingsScreen';
import { ProfileNotificationsScreen } from './screens/ProfileNotificationsScreen';
import { ProfilePrivacyScreen } from './screens/ProfilePrivacyScreen';
import { ProfileHelpScreen } from './screens/ProfileHelpScreen';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/splash" element={<SplashScreen />} />
        <Route path="/onboarding" element={<Onboarding />} />
        
        <Route element={<Layout />}>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/wallpapers" element={<HomeScreen />} />
          <Route path="/ringtones" element={<RingtoneScreen />} />
          <Route path="/favorites" element={<FavoritesScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="/profile/settings" element={<ProfileSettingsScreen />} />
          <Route path="/profile/notifications" element={<ProfileNotificationsScreen />} />
          <Route path="/profile/privacy" element={<ProfilePrivacyScreen />} />
          <Route path="/profile/help" element={<ProfileHelpScreen />} />
        </Route>

        <Route path="/wallpaper/:id" element={<WallpaperDetail />} />
        
        {/* Default route to splash */}
        <Route path="*" element={<SplashScreen />} />
      </Routes>
    </Router>
  );
}
