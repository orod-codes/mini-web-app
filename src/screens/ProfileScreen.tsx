import React from 'react';
import { Settings, Shield, Bell, HelpCircle, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const ProfileScreen = () => {
  const navigate = useNavigate();
  const menuItems = [
    { icon: Settings, label: 'Settings', path: '/profile/settings' },
    { icon: Bell, label: 'Notifications', path: '/profile/notifications' },
    { icon: Shield, label: 'Privacy & Security', path: '/profile/privacy' },
    { icon: HelpCircle, label: 'Help & Support', path: '/profile/help' },
  ];

  return (
    <div className="px-6 pt-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="text-white/40 text-sm">Settings & preferences</p>
      </header>

      <div className="space-y-2">
        {menuItems.map((item, i) => (
          <button 
            key={i}
            onClick={() => navigate(item.path)}
            className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-transparent hover:border-white/10 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="p-2 bg-white/5 rounded-xl group-hover:bg-brand-gold group-hover:text-black transition-colors">
                <item.icon size={20} />
              </div>
              <span className="font-medium">{item.label}</span>
            </div>
            <ChevronRight size={18} className="text-white/20" />
          </button>
        ))}
      </div>

      <div className="mt-12 text-center">
        <p className="text-[10px] text-white/20 uppercase tracking-[0.3em]">FaithVibe v1.0.0</p>
      </div>
    </div>
  );
};
