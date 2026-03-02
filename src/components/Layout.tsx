import React from 'react';
import { Outlet } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { TelegramBootstrap } from '../telegram/TelegramBootstrap';
import { ThemeBootstrap } from '../theme/ThemeBootstrap';
import { ReminderBootstrap } from '../notifications/ReminderBootstrap';

export const Layout = () => {
  return (
    <div className="min-h-screen pb-32">
      <TelegramBootstrap />
      <ThemeBootstrap />
      <ReminderBootstrap />
      <Outlet />
      <BottomNav />
    </div>
  );
};
