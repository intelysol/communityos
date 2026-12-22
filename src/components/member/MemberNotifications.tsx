import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, ChevronRight } from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { formatRelativeTime } from '../../i18n/translations';
import { NotificationCategory, ServiceSubTab } from '../../types/community';
import { Button, EmptyState, SectionHeading } from '../ui/DesignSystem';

export function MemberNotifications({
  onDeepLink,
}: {
  onDeepLink: (target: ServiceSubTab) => void;
}) {
  const { notifications, unreadNotificationCount, markNotificationRead, markAllNotificationsRead } =
    useCommunity();
  const [category, setCategory] = useState<'all' | NotificationCategory>('all');

  const filtered = useMemo(
    () =>
      category === 'all'
        ? notifications
        : notifications.filter((n) => n.category === category),
    [notifications, category]
  );

  const handleOpen = (id: string, deepLinkTarget: string) => {
    void markNotificationRead(id);
    if (deepLinkTarget.includes('financials')) onDeepLink('financials');
    else if (deepLinkTarget.includes('complaints')) onDeepLink('complaints');
    else if (deepLinkTarget.includes('visitors')) onDeepLink('visitors');
    else onDeepLink('events');
  };

  return (
    <div className="space-y-5">
      <SectionHeading
        title="Notifications Center"
        subtitle={`${unreadNotificationCount} unread · Push, In-App & WhatsApp alerts`}
        action={
          unreadNotificationCount > 0 ? (
            <Button variant="secondary" size="sm" onClick={() => void markAllNotificationsRead()}>
              <CheckCheck className="w-4 h-4" />
              Mark All Read
            </Button>
          ) : undefined
        }
      />

      {/* Category Filter Bar */}
      <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
        <div className="inline-flex p-1 bg-slate-200/75 dark:bg-slate-800/80 rounded-xl">
          {(
            [
              ['all', 'All'],
              ['billing', 'Billing'],
              ['security', 'Security'],
              ['complaints', 'Complaints'],
              ['community', 'Community'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                category === key
                  ? 'bg-white dark:bg-[#111A2C] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title="You are all caught up"
          description="No notifications match this filter right now."
        />
      ) : (
        <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleOpen(item.id, item.deepLinkTarget)}
              className={`w-full text-start p-4 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                !item.read
                  ? 'bg-sky-50/50 dark:bg-sky-950/20 hover:bg-sky-50 dark:hover:bg-sky-950/30'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold capitalize text-[#0F2942] dark:text-sky-300">
                    {item.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase">{item.channel.replace('_', ' ')}</span>
                  {item.whatsappStatus !== 'none' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400">
                        WhatsApp {item.whatsappStatus}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(item.createdAtIso)}</span>
                </div>
                <p
                  className={`mt-1 text-sm ${
                    !item.read
                      ? 'font-bold text-slate-900 dark:text-slate-100'
                      : 'font-semibold text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.message}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 pt-1">
                {!item.read && (
                  <span className="text-[11px] font-bold text-[#0D9488]">New</span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
