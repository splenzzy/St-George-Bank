import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  CreditCard,
  FileText,
  Gift,
  Headset,
  Loader2,
  Mail,
  MapPin,
  Monitor,
  Moon,
  Plane,
  Shield,
  Sliders,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { useActionFeedback } from '../hooks/useActionFeedback';
import { useSystemDarkMode } from '../hooks/useTheme';
import { BankAccount, BankMessage, ThemeMode } from '../types/banking';
import { formatBsb } from '../utils/formatters';
import { PWAInstallButton } from './PWAInstallControls';
import { StGeorgeAppLogo } from './StGeorgeBrand';

export function MessagesView({
  messages,
  onMarkRead,
  onMarkAllRead,
  onOpenSupport,
}: {
  messages: BankMessage[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenSupport?: () => void;
}) {
  const { notifySuccess, notifyLoading } = useActionFeedback();
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const unread = messages.filter((m) => m.unread).length;

  const handleMarkAll = () => {
    if (isMarkingAll || unread === 0) return;
    setIsMarkingAll(true);
    notifyLoading('Marking all messages as read...');
    window.setTimeout(() => {
      onMarkAllRead();
      setIsMarkingAll(false);
      notifySuccess('All messages marked as read.');
    }, 300);
  };

  const handleMessageClick = (msg: BankMessage) => {
    if (!msg.unread) return;
    onMarkRead(msg.id);
    notifySuccess(`Marked "${msg.title}" as read.`);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white dark:bg-[#131C17]">
      <div className="shrink-0 p-4 border-b border-[#E5E7E5] dark:border-[#24332B] bg-[#FAFAFA] dark:bg-[#17221C] flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1C2B23] dark:text-[#ECF1ED]">Messages</h2>
          <p className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">
            {unread > 0 ? `${unread} unread alerts` : 'All messages read'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {onOpenSupport && (
            <button
              type="button"
              onClick={onOpenSupport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0A3B23] hover:bg-[#072B19] dark:bg-[#18643B] dark:hover:bg-[#1E7A48] rounded-[4px] cursor-pointer whitespace-nowrap"
            >
              <Headset className="w-3.5 h-3.5 text-[#89CF29]" />
              <span>AI Support</span>
            </button>
          )}
          {unread > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              disabled={isMarkingAll}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D71518] dark:text-[#FF6B6E] hover:underline disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              {isMarkingAll && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isMarkingAll ? 'Marking...' : 'Mark all read'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="divide-y divide-[#ECECEC] dark:divide-[#233229] flex-1 min-h-0 overflow-y-auto">
        {messages.map((msg) => (
          <button
            key={msg.id}
            type="button"
            onClick={() => handleMessageClick(msg)}
            className={`w-full text-left p-4 transition-colors cursor-pointer ${
              msg.unread
                ? 'bg-[#F7FBF1] dark:bg-[#1B2B1F] hover:bg-[#EFF7E4] dark:hover:bg-[#223527]'
                : 'bg-white dark:bg-[#131C17] hover:bg-[#FAFAFA] dark:hover:bg-[#18231D]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mail className={`w-4 h-4 shrink-0 ${msg.unread ? 'text-[#68AA14] dark:text-[#89CF29]' : 'text-[#757D78] dark:text-[#8A9890]'}`} />
                <span className={`text-sm ${msg.unread ? 'font-bold text-[#1C2B23] dark:text-[#ECF1ED]' : 'font-medium text-[#2C3832] dark:text-[#C9D5CD]'}`}>
                  {msg.title}
                </span>
              </div>
              <span className="text-[11px] text-[#7A827D] dark:text-[#8A9890] shrink-0">{msg.timestamp}</span>
            </div>
            <p className="text-xs text-[#4A554F] dark:text-[#A4B2AA] mt-1.5 leading-relaxed pl-6">{msg.body}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export function InvitationsView({
  sentInvitations = [],
  onSendInvitation,
  onOpenTravelOffer,
}: {
  sentInvitations?: string[];
  onSendInvitation?: (email: string) => void;
  onOpenTravelOffer: () => void;
}) {
  const { notifySuccess, notifyError, notifyLoading } = useActionFeedback();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;
    setInviteError(null);

    const trimmed = inviteEmail.trim();
    if (!trimmed) {
      const msg = 'Please enter an email address to send an invitation.';
      setInviteError(msg);
      notifyError(msg);
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      const msg = 'Please enter a valid email address (e.g. partner@example.com.au).';
      setInviteError(msg);
      notifyError(msg);
      return;
    }

    if (sentInvitations.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      const msg = `An invitation has already been sent to ${trimmed}.`;
      setInviteError(msg);
      notifyError(msg);
      return;
    }

    setIsSending(true);
    notifyLoading(`Sending invitation to ${trimmed}...`);
    window.setTimeout(() => {
      onSendInvitation?.(trimmed);
      setInviteEmail('');
      setIsSending(false);
      notifySuccess(`Joint account invitation sent to ${trimmed}.`);
    }, 450);
  };

  return (
    <div className="p-5 space-y-5 bg-white dark:bg-[#131C17] h-full overflow-y-auto">
      <div>
        <h2 className="font-display text-lg font-bold text-[#1C2B23] dark:text-[#ECF1ED]">Invitations &amp; Offers</h2>
        <p className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">
          Share accounts, invite family, or explore exclusive St.George customer offers.
        </p>
      </div>

      {/* Featured Travel Card Promo matching the Welcome screen */}
      <div className="p-4 rounded-[4px] border border-[#DCE6D0] dark:border-[#2C4233] bg-gradient-to-br from-[#F7FBF1] to-white dark:from-[#1A2A20] dark:to-[#131C17] space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0A3B23] dark:text-[#89CF29]">
          <Plane className="w-4 h-4 text-[#68AA14] dark:text-[#89CF29]" />
          <span>Travelling? Exclusive Card Offer</span>
        </div>
        <div className="text-base font-bold text-[#1C2B23] dark:text-[#ECF1ED]">$50 on us + win a $10k holiday</div>
        <p className="text-xs text-[#4A554F] dark:text-[#A4B2AA]">
          Apply for a new St.George Amplify Signature or Vertigo card. T&amp;Cs apply.
        </p>
        <button
          type="button"
          onClick={onOpenTravelOffer}
          className="mt-1 px-4 py-2 text-xs font-semibold text-white bg-[#D71518] hover:bg-[#B01013] rounded-[4px] cursor-pointer"
        >
          Learn more
        </button>
      </div>

      {/* Joint Account Invitation */}
      <form
        noValidate
        onSubmit={handleSendInvite}
        className="p-4 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] space-y-3"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">
          <UserCheck className="w-4 h-4 text-[#0A3B23] dark:text-[#89CF29]" />
          <span>Invite someone to a Joint Account</span>
        </div>
        <p className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">
          Send a secure St.George invitation to share Complete Freedom (112879 417277531) or open a new joint saver.
        </p>

        {inviteError && (
          <div className="p-2.5 bg-[#FFF5F5] dark:bg-[#2A1415] border border-[#F5C6C6] dark:border-[#7A2024] rounded-[4px] text-xs text-[#B41114] dark:text-[#FCA5A5] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{inviteError}</span>
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => {
              setInviteEmail(e.target.value);
              if (inviteError) setInviteError(null);
            }}
            placeholder="partner@example.com.au"
            className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#101814] text-[#1C2B23] dark:text-[#ECF1ED] border border-[#D4D8D4] dark:border-[#2E3F35] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
          />
          <button
            type="submit"
            disabled={isSending}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0A3B23] hover:bg-[#072B19] dark:bg-[#68AA14] dark:hover:bg-[#5A9410] disabled:opacity-60 rounded-[4px] cursor-pointer disabled:cursor-not-allowed"
          >
            {isSending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isSending ? 'Sending...' : 'Send Invite'}</span>
          </button>
        </div>
        {sentInvitations.length > 0 && (
          <div className="text-xs text-[#3B6B08] dark:text-[#89CF29] space-y-1 pt-1">
            {sentInvitations.map((email, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Invitation sent to {email}</span>
              </div>
            ))}
          </div>
        )}
      </form>

      <div className="p-4 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Gift className="w-5 h-5 text-[#D71518]" />
          <div>
            <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">Refer a friend for $50</div>
            <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">Share code: JAMES-STG50</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ServicesView({
  customerName,
  accounts,
  travelNotice = false,
  themeMode = 'light',
  onChangeThemeMode,
  onToggleTravelNotice,
  onToggleQuickBalanceAccount,
  onOpenQuickBalanceSetup,
  onOpenDigitalCard,
  onOpenBranchAtm,
  onOpenStatements,
  onOpenSupport,
}: {
  customerName: string;
  accounts: BankAccount[];
  travelNotice?: boolean;
  themeMode?: ThemeMode;
  onChangeThemeMode?: (mode: ThemeMode) => void;
  onToggleTravelNotice?: () => void;
  onToggleQuickBalanceAccount: (accountId: string) => void;
  onOpenQuickBalanceSetup?: () => void;
  onOpenDigitalCard: () => void;
  onOpenBranchAtm: () => void;
  onOpenStatements?: () => void;
  onOpenSupport?: () => void;
}) {
  const { notifySuccess, notifyError, notifyLoading } = useActionFeedback();
  const systemDark = useSystemDarkMode();
  const [copied, setCopied] = useState(false);
  const [isUpdatingNotice, setIsUpdatingNotice] = useState(false);
  const [updatingTheme, setUpdatingTheme] = useState<ThemeMode | null>(null);
  const primary = accounts[0];

  const handleCopy = async () => {
    if (!primary) return;
    try {
      if (!navigator.clipboard) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(
        `${customerName} · BSB ${primary.bsb} · Acc ${primary.accountNumber}`
      );
      setCopied(true);
      notifySuccess('Account details copied to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      notifyError('Unable to copy account details to clipboard.');
    }
  };

  const handleToggleNotice = () => {
    if (isUpdatingNotice) return;
    const nextNotice = !travelNotice;
    setIsUpdatingNotice(true);
    notifyLoading(
      nextNotice
        ? 'Activating overseas travel notification...'
        : 'Updating overseas travel notification...'
    );
    window.setTimeout(() => {
      onToggleTravelNotice?.();
      setIsUpdatingNotice(false);
      notifySuccess(
        nextNotice
          ? 'Overseas travel notification activated.'
          : 'Overseas travel notification turned off.'
      );
    }, 380);
  };

  const handleSelectTheme = (nextMode: ThemeMode) => {
    if (updatingTheme || !onChangeThemeMode) return;
    if (nextMode === themeMode) {
      notifySuccess(
        nextMode === 'system'
          ? `System mode is already active (${systemDark ? 'Dark' : 'Light'}).`
          : `${nextMode === 'dark' ? 'Dark' : 'Light'} mode is already active.`
      );
      return;
    }

    setUpdatingTheme(nextMode);
    const label =
      nextMode === 'system'
        ? `System mode (${systemDark ? 'Dark' : 'Light'})`
        : nextMode === 'dark'
        ? 'Dark mode'
        : 'Light mode';
    notifyLoading(`Switching appearance to ${label}...`);

    window.setTimeout(() => {
      try {
        onChangeThemeMode(nextMode);
        notifySuccess(`Appearance updated to ${label}.`);
      } catch {
        notifyError('Failed to save theme preference.');
      } finally {
        setUpdatingTheme(null);
      }
    }, 220);
  };

  const themeOptions: {
    id: ThemeMode;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'light', label: 'Light', Icon: Sun },
    { id: 'dark', label: 'Dark', Icon: Moon },
    { id: 'system', label: 'System', Icon: Monitor },
  ];

  return (
    <div className="p-5 space-y-5 bg-white dark:bg-[#131C17] h-full overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1C2B23] dark:text-[#ECF1ED]">Services &amp; Settings</h2>
          <p className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">Manage your St.George banking preferences and security.</p>
        </div>
        <PWAInstallButton compact />
      </div>

      {/* Primary Account Identity Card */}
      <div className="p-4 rounded-[4px] border border-[#DCE6D0] dark:border-[#2C4233] bg-[#F7FBF1] dark:bg-[#18261C] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <StGeorgeAppLogo className="w-11 h-11 rounded-lg" />
          <div>
            <div className="text-sm font-bold text-[#1C2B23] dark:text-[#ECF1ED]">{customerName}</div>
            <div className="text-xs font-mono-num text-[#3B4640] dark:text-[#A9B8AF] mt-0.5">
              BSB {formatBsb(primary.bsb)} · Account {primary.accountNumber}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white dark:bg-[#131C17] border border-[#C8D4BC] dark:border-[#2F4436] rounded-[3px] text-[#1C2B23] dark:text-[#ECF1ED] hover:bg-[#F2F5EE] dark:hover:bg-[#1E2E24] cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#3B6B08] dark:text-[#89CF29]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy Details'}</span>
        </button>
      </div>

      {/* Appearance / Theme Switcher */}
      <div className="p-4 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">App Theme</div>
            <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">
              {themeMode === 'system'
                ? `Following device setting (${systemDark ? 'Dark' : 'Light'})`
                : `${themeMode === 'dark' ? 'Dark' : 'Light'} appearance active`}
            </div>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Theme mode"
          className="grid grid-cols-3 gap-1.5 p-1 bg-[#EFF2EF] dark:bg-[#0F1713] border border-[#DCE0DC] dark:border-[#24332B] rounded-[4px]"
        >
          {themeOptions.map(({ id, label, Icon }) => {
            const active = themeMode === id;
            const loadingThis = updatingTheme === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={Boolean(updatingTheme)}
                onClick={() => handleSelectTheme(id)}
                className={`py-2 px-2.5 text-xs font-semibold rounded-[3px] flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-white dark:bg-[#213127] text-[#0A3B23] dark:text-[#89CF29] shadow-xs ring-1 ring-[#D4DCD4] dark:ring-[#3A5444]'
                    : 'text-[#4A554F] dark:text-[#9AA8A0] hover:text-[#1C2B23] dark:hover:text-[#ECF1ED]'
                }`}
              >
                {loadingThis ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Icon className="w-3.5 h-3.5" />
                )}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={onOpenDigitalCard}
          className="p-3.5 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] text-left hover:bg-[#FAFAFA] dark:hover:bg-[#1D2B23] transition-colors cursor-pointer"
        >
          <CreditCard className="w-5 h-5 text-[#0A3B23] dark:text-[#89CF29] mb-2" />
          <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">Digital Card</div>
          <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">Dynamic CVV &amp; card lock</div>
        </button>
        <button
          type="button"
          onClick={onOpenBranchAtm}
          className="p-3.5 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] text-left hover:bg-[#FAFAFA] dark:hover:bg-[#1D2B23] transition-colors cursor-pointer"
        >
          <MapPin className="w-5 h-5 text-[#D71518] mb-2" />
          <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">Branch &amp; ATM</div>
          <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">Find nearby Smart ATMs</div>
        </button>
        {onOpenStatements && (
          <button
            type="button"
            onClick={onOpenStatements}
            className="p-3.5 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] text-left hover:bg-[#FAFAFA] dark:hover:bg-[#1D2B23] transition-colors cursor-pointer"
          >
            <FileText className="w-5 h-5 text-[#68AA14] dark:text-[#89CF29] mb-2" />
            <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">Statements</div>
            <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">Statement of Account &amp; PDF</div>
          </button>
        )}
        {onOpenSupport && (
          <button
            type="button"
            onClick={onOpenSupport}
            className="p-3.5 border border-[#DCE6D0] dark:border-[#2C4233] bg-[#F7FBF1] dark:bg-[#18261C] rounded-[4px] text-left hover:bg-[#EEF6E4] dark:hover:bg-[#203326] transition-colors cursor-pointer"
          >
            <Headset className="w-5 h-5 text-[#0A3B23] dark:text-[#89CF29] mb-2" />
            <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">AI Support</div>
            <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">24/7 OpenRouter virtual help</div>
          </button>
        )}
      </div>

      {/* Quick Balance Account Selection */}
      <div className="border border-[#E2E6E2] dark:border-[#26352C] rounded-[4px] divide-y divide-[#ECECEC] dark:divide-[#24332B]">
        <div className="px-4 py-3 bg-[#FAFAFA] dark:bg-[#17221C] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#0A3B23] dark:text-[#89CF29]" />
            <span className="text-xs font-bold text-[#1C2B23] dark:text-[#ECF1ED]">Quick Balance Accounts</span>
          </div>
          {onOpenQuickBalanceSetup && (
            <button
              type="button"
              onClick={onOpenQuickBalanceSetup}
              className="text-xs font-semibold text-[#D71518] dark:text-[#FF6B6E] hover:underline cursor-pointer"
            >
              Customise setup
            </button>
          )}
        </div>
        {accounts.map((acc) => (
          <label
            key={acc.id}
            className="px-4 py-3 flex items-center justify-between text-sm cursor-pointer hover:bg-[#FAFAFA] dark:hover:bg-[#18231D]"
          >
            <div>
              <div className="font-medium text-[#1C2B23] dark:text-[#ECF1ED]">{acc.name}</div>
              <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0] font-mono-num">
                {acc.bsb} {acc.accountNumber}
              </div>
            </div>
            <input
              type="checkbox"
              checked={acc.quickBalanceEnabled}
              onChange={() => {
                onToggleQuickBalanceAccount(acc.id);
                notifySuccess(
                  `${acc.name} ${
                    acc.quickBalanceEnabled ? 'removed from' : 'added to'
                  } Quick balance.`
                );
              }}
              className="w-4 h-4 accent-[#0A3B23] dark:accent-[#74B71B] cursor-pointer"
            />
          </label>
        ))}
      </div>

      {/* Travel Notice Toggle */}
      <div className="p-4 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="w-4 h-4 text-[#0A3B23] dark:text-[#89CF29]" />
          <div>
            <div className="text-sm font-medium text-[#1C2B23] dark:text-[#ECF1ED]">Overseas Travel Notification</div>
            <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">
              {travelNotice
                ? 'Active — St.George fraud monitoring notified of upcoming travel'
                : 'Let us know before you travel overseas'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleToggleNotice}
          disabled={isUpdatingNotice}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
            travelNotice
              ? 'bg-[#68AA14] text-white'
              : 'bg-[#ECECEC] dark:bg-[#233229] text-[#1C2B23] dark:text-[#ECF1ED] hover:bg-[#E0E0E0] dark:hover:bg-[#2C3F34]'
          }`}
        >
          {isUpdatingNotice && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>{isUpdatingNotice ? 'Updating...' : travelNotice ? 'Active' : 'Set Notice'}</span>
        </button>
      </div>
    </div>
  );
}

export function ProfileAuthModal({
  customerName,
  accounts,
  isLoggedIn,
  onToggleQuickBalanceAccount,
  onLogOn,
  onLogout,
  onClose,
}: {
  customerName: string;
  accounts: BankAccount[];
  isLoggedIn: boolean;
  onToggleQuickBalanceAccount: (id: string) => void;
  onLogOn: () => void;
  onLogout: () => void;
  onClose: () => void;
}) {
  const { notifySuccess, notifyLoading } = useActionFeedback();
  const [isAuthBusy, setIsAuthBusy] = useState(false);
  const primary = accounts[0];

  const handleAuthAction = (loggingIn: boolean) => {
    if (isAuthBusy) return;
    setIsAuthBusy(true);
    notifyLoading(loggingIn ? 'Signing in securely...' : 'Signing out...');
    window.setTimeout(() => {
      if (loggingIn) {
        onLogOn();
        notifySuccess(`Signed in as ${customerName}.`);
      } else {
        onLogout();
        notifySuccess('Signed out safely.');
      }
      setIsAuthBusy(false);
      onClose();
    }, 380);
  };

  return (
    <div className="p-5 space-y-4 bg-white dark:bg-[#131C17]">
      <div className="flex items-center justify-between pb-3 border-b border-[#ECECEC] dark:border-[#24332B]">
        <div className="flex items-center gap-3">
          <StGeorgeAppLogo className="w-11 h-11 rounded-xl" />
          <div>
            <h3 className="font-display text-base font-bold text-[#1C2B23] dark:text-[#ECF1ED]">{customerName}</h3>
            <p className="text-xs font-mono-num text-[#5A645F] dark:text-[#9AA8A0]">
              BSB {formatBsb(primary.bsb)} · Acc {primary.accountNumber}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#5A645F] dark:text-[#9AA8A0] cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div>
        <div className="text-xs font-semibold text-[#3B4640] dark:text-[#C5D1C9] mb-2">
          Show in Quick Balance (pre-login)
        </div>
        <div className="border border-[#E2E6E2] dark:border-[#26352C] rounded-[4px] divide-y divide-[#ECECEC] dark:divide-[#24332B]">
          {accounts.map((acc) => (
            <label
              key={acc.id}
              className="px-3.5 py-2.5 flex items-center justify-between text-xs cursor-pointer hover:bg-[#FAFAFA] dark:hover:bg-[#18231D]"
            >
              <div>
                <div className="font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">{acc.name}</div>
                <div className="font-mono-num text-[#5A645F] dark:text-[#9AA8A0]">
                  {acc.bsb} {acc.accountNumber}
                </div>
              </div>
              <input
                type="checkbox"
                checked={acc.quickBalanceEnabled}
                onChange={() => {
                  onToggleQuickBalanceAccount(acc.id);
                  notifySuccess(
                    `${acc.name} ${
                      acc.quickBalanceEnabled ? 'removed from' : 'added to'
                    } Quick balance.`
                  );
                }}
                className="w-4 h-4 accent-[#0A3B23] dark:accent-[#74B71B] cursor-pointer"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="pt-2 flex items-center justify-end gap-2">
        {isLoggedIn ? (
          <button
            type="button"
            disabled={isAuthBusy}
            onClick={() => handleAuthAction(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1C2B23] dark:text-[#ECF1ED] bg-[#EFEFEF] dark:bg-[#233229] hover:bg-[#E2E2E2] dark:hover:bg-[#2C3F34] disabled:opacity-60 rounded-[4px] cursor-pointer disabled:cursor-not-allowed"
          >
            {isAuthBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isAuthBusy ? 'Logging out...' : 'Log out'}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={isAuthBusy}
            onClick={() => handleAuthAction(true)}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-[#0A3B23] hover:bg-[#072B19] dark:bg-[#68AA14] dark:hover:bg-[#5A9410] disabled:opacity-60 rounded-[4px] cursor-pointer disabled:cursor-not-allowed"
          >
            {isAuthBusy && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isAuthBusy ? 'Logging on...' : 'Log on to St.George Internet Banking'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
