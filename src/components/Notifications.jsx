import React from 'react';
import { CheckCircle, XCircle, AlertCircle, Info } from 'lucide-react';
import { useStore } from '../services/store';
import clsx from 'clsx';

const icons = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertCircle,
  info: Info
};

const styles = {
  success: 'bg-accent-success/20 border-accent-success/50 text-accent-success',
  error: 'bg-accent-danger/20 border-accent-danger/50 text-accent-danger',
  warning: 'bg-accent-warning/20 border-accent-warning/50 text-accent-warning',
  info: 'bg-accent-info/20 border-accent-info/50 text-accent-info'
};

function Notifications() {
  const { notifications } = useStore();

  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 space-y-2">
      {notifications.map((notification) => {
        const Icon = icons[notification.type] || Info;
        return (
          <div
            key={notification.id}
            className={clsx(
              'flex items-center gap-3 px-4 py-3 rounded-lg border animate-slide-up',
              styles[notification.type] || styles.info
            )}
          >
            <Icon className="w-5 h-5" />
            <span className="text-sm font-medium">{notification.message}</span>
          </div>
        );
      })}
    </div>
  );
}

export default Notifications;
