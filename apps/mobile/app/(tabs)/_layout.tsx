import { Tabs } from 'expo-router';
import React from 'react';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#181520',
          borderTopColor: '#2d2838',
          height: 62,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: '#ec4899',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '▶ For You' }} />
      <Tabs.Screen name="tracker" options={{ title: '📊 Tracker' }} />
      <Tabs.Screen name="consult" options={{ title: '🩺 Consult' }} />
      <Tabs.Screen name="learn" options={{ title: '📚 Learn' }} />
    </Tabs>
  );
}
