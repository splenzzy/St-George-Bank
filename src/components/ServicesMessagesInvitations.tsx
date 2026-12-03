import React, { useState } from 'react';
import {
  Check,
  Copy,
  CreditCard,
  FileText,
  Gift,
  Mail,
  MapPin,
  Plane,
  Shield,
  Sliders,
  UserCheck,
  X,
} from 'lucide-react';
import { BankAccount, BankMessage } from '../types/banking';
import { formatBsb } from '../utils/formatters';
import { PWAInstallButton } from './PWAInstallControls';
import { StGeorgeAppLogo } from './StGeorgeBrand';

export function MessagesView({
  messages,
  onMarkRead,
  onMarkAllRead,
}: {
  messages: BankMessage[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}) {
  const unread = messages.filter((m) => m.unread).length;

  return (
    <div className="flex flex-col h-full min-h-0 bg-white">
      <div className="shrink-0 p-4 border-b border-[#E5E7E5] bg-[#FAFAFA] flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1C2B23]">Messages</h2>
          <p className="text-xs text-[#5A645F]">
            {unread > 0 ? `${unread} unread alerts` : 'All messages read'}
          </p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="text-xs font-semibold text-[#D71518] hover:underline cursor-pointer"
          >
            Mark all read
          </button>
        )}
      </div>

      <div className="divide-y divide-[#ECECEC] flex-1 min-h-0 overflow-y-auto">
        {messages.map((msg) => (
          <button
            key={msg.id}
            type="button"
            onClick={() => onMarkRead(msg.id)}
            className={`w-full text-left p-4 transition-colors cursor-pointer ${
              msg.unread ? 'bg-[#F7FBF1] hover:bg-[#EFF7E4]' : 'bg-white hover:bg-[#FAFAFA]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mail className={`w-4 h-4 shrink-0 ${msg.unread ? 'text-[#68AA14]' : 'text-[#757D78]'}`} />
                <span className={`text-sm ${msg.unread ? 'font-bold text-[#1C2B23]' : 'font-medium text-[#2C3832]'}`}>
                  {msg.title}
                </span>
              </div>
              <span className="text-[11px] text-[#7A827D] shrink-0">{msg.timestamp}</span>
            </div>
            <p className="text-xs text-[#4A554F] mt-1.5 leading-relaxed pl-6">{msg.body}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export function InvitationsView({ onOpenTravelOffer }: { onOpenTravelOffer: () => void }) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [sentList, setSentList] = useState<string[]>([]);

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setSentList((prev) => [inviteEmail.trim(), ...prev]);
    setInviteEmail('');
  };

  return (
    <div className="p-5 space-y-5 bg-white h-full overflow-y-auto">
      <div>
        <h2 className="font-display text-lg font-bold text-[#1C2B23]">Invitations &amp; Offers</h2>
        <p className="text-xs text-[#5A645F]">
          Share accounts, invite family, or explore exclusive St.George customer offers.
        </p>
      </div>

      {/* Featured Travel Card Promo matching the Welcome screen */}
      <div className="p-4 rounded-[4px] border border-[#DCE6D0] bg-gradient-to-br from-[#F7FBF1] to-white space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0A3B23]">
          <Plane className="w-4 h-4 text-[#68AA14]" />
          <span>Travelling? Exclusive Card Offer</span>
        </div>
        <div className="text-base font-bold text-[#1C2B23]">$50 on us + win a $10k holiday</div>
        <p className="text-xs text-[#4A554F]">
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
      <form onSubmit={handleSendInvite} className="p-4 border border-[#E2E6E2] rounded-[4px] space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1C2B23]">
          <UserCheck className="w-4 h-4 text-[#0A3B23]" />
          <span>Invite someone to a Joint Account</span>
        </div>
        <p className="text-xs text-[#5A645F]">
          Send a secure St.George invitation to share Complete Freedom (112879 417277531) or open a new joint saver.
        </p>
        <div className="flex gap-2">
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="partner@example.com.au"
            className="flex-1 px-3 py-2 text-sm border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0A3B23] hover:bg-[#072B19] rounded-[4px] cursor-pointer"
          >
            Send Invite
          </button>
        </div>
        {sentList.length > 0 && (
          <div className="text-xs text-[#3B6B08] space-y-1 pt-1">
            {sentList.map((email, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Invitation sent to {email}</span>
              </div>
            ))}
          </div>
        )}
      </form>

      <div className="p-4 border border-[#E2E6E2] rounded-[4px] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Gift className="w-5 h-5 text-[#D71518]" />
          <div>
            <div className="text-sm font-semibold text-[#1C2B23]">Refer a friend for $50</div>
            <div className="text-xs text-[#5A645F]">Share code: JAMES-STG50</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ServicesView({
  customerName,
  accounts,
  onToggleQuickBalanceAccount,
  onOpenQuickBalanceSetup,
  onOpenDigitalCard,
  onOpenBranchAtm,
  onOpenStatements,
}: {
  customerName: string;
  accounts: BankAccount[];
  onToggleQuickBalanceAccount: (accountId: string) => void;
  onOpenQuickBalanceSetup?: () => void;
  onOpenDigitalCard: () => void;
  onOpenBranchAtm: () => void;
  onOpenStatements?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [travelNotice, setTravelNotice] = useState(false);
  const primary = accounts[0];

  const handleCopy = () => {
    if (!primary) return;
    navigator.clipboard?.writeText(`${customerName} · BSB ${primary.bsb} · Acc ${primary.accountNumber}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="p-5 space-y-5 bg-white h-full overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1C2B23]">Services &amp; Settings</h2>
          <p className="text-xs text-[#5A645F]">Manage your St.George banking preferences and security.</p>
        </div>
        <PWAInstallButton compact />
      </div>

      {/* Primary Account Identity Card */}
      <div className="p-4 rounded-[4px] border border-[#DCE6D0] bg-[#F7FBF1] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <StGeorgeAppLogo className="w-11 h-11 rounded-lg" />
          <div>
            <div className="text-sm font-bold text-[#1C2B23]">{customerName}</div>
            <div className="text-xs font-mono-num text-[#3B4640] mt-0.5">
              BSB {formatBsb(primary.bsb)} · Account {primary.accountNumber}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-[#C8D4BC] rounded-[3px] text-[#1C2B23] hover:bg-[#F2F5EE] cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#3B6B08]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy Details'}</span>
        </button>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onOpenDigitalCard}
          className="p-3.5 border border-[#E2E6E2] rounded-[4px] text-left hover:bg-[#FAFAFA] transition-colors cursor-pointer"
        >
          <CreditCard className="w-5 h-5 text-[#0A3B23] mb-2" />
          <div className="text-sm font-semibold text-[#1C2B23]">Digital Card</div>
          <div className="text-xs text-[#5A645F]">Dynamic CVV &amp; card lock</div>
        </button>
        <button
          type="button"
          onClick={onOpenBranchAtm}
          className="p-3.5 border border-[#E2E6E2] rounded-[4px] text-left hover:bg-[#FAFAFA] transition-colors cursor-pointer"
        >
          <MapPin className="w-5 h-5 text-[#D71518] mb-2" />
          <div className="text-sm font-semibold text-[#1C2B23]">Branch &amp; ATM</div>
          <div className="text-xs text-[#5A645F]">Find nearby Smart ATMs</div>
        </button>
        {onOpenStatements && (
          <button
            type="button"
            onClick={onOpenStatements}
            className="p-3.5 border border-[#E2E6E2] rounded-[4px] text-left hover:bg-[#FAFAFA] transition-colors cursor-pointer"
          >
            <FileText className="w-5 h-5 text-[#68AA14] mb-2" />
            <div className="text-sm font-semibold text-[#1C2B23]">Statements</div>
            <div className="text-xs text-[#5A645F]">Statement of Account &amp; PDF</div>
          </button>
        )}
      </div>

      {/* Quick Balance Account Selection */}
      <div className="border border-[#E2E6E2] rounded-[4px] divide-y divide-[#ECECEC]">
        <div className="px-4 py-3 bg-[#FAFAFA] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#0A3B23]" />
            <span className="text-xs font-bold text-[#1C2B23]">Quick Balance Accounts</span>
          </div>
          {onOpenQuickBalanceSetup && (
            <button
              type="button"
              onClick={onOpenQuickBalanceSetup}
              className="text-xs font-semibold text-[#D71518] hover:underline cursor-pointer"
            >
              Customise setup
            </button>
          )}
        </div>
        {accounts.map((acc) => (
          <label
            key={acc.id}
            className="px-4 py-3 flex items-center justify-between text-sm cursor-pointer hover:bg-[#FAFAFA]"
          >
            <div>
              <div className="font-medium text-[#1C2B23]">{acc.name}</div>
              <div className="text-xs text-[#5A645F] font-mono-num">
                {acc.bsb} {acc.accountNumber}
              </div>
            </div>
            <input
              type="checkbox"
              checked={acc.quickBalanceEnabled}
              onChange={() => onToggleQuickBalanceAccount(acc.id)}
              className="w-4 h-4 accent-[#0A3B23] cursor-pointer"
            />
          </label>
        ))}
      </div>

      {/* Travel Notice Toggle */}
      <div className="p-4 border border-[#E2E6E2] rounded-[4px] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="w-4 h-4 text-[#0A3B23]" />
          <div>
            <div className="text-sm font-medium text-[#1C2B23]">Overseas Travel Notification</div>
            <div className="text-xs text-[#5A645F]">
              {travelNotice
                ? 'Active — St.George fraud monitoring notified of upcoming travel'
                : 'Let us know before you travel overseas'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setTravelNotice((v) => !v)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
            travelNotice
              ? 'bg-[#68AA14] text-white'
              : 'bg-[#ECECEC] text-[#1C2B23] hover:bg-[#E0E0E0]'
          }`}
        >
          {travelNotice ? 'Active' : 'Set Notice'}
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
  const primary = accounts[0];
  return (
    <div className="p-5 space-y-4 bg-white">
      <div className="flex items-center justify-between pb-3 border-b border-[#ECECEC]">
        <div className="flex items-center gap-3">
          <StGeorgeAppLogo className="w-11 h-11 rounded-xl" />
          <div>
            <h3 className="font-display text-base font-bold text-[#1C2B23]">{customerName}</h3>
            <p className="text-xs font-mono-num text-[#5A645F]">
              BSB {formatBsb(primary.bsb)} · Acc {primary.accountNumber}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-black/5 text-[#5A645F] cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div>
        <div className="text-xs font-semibold text-[#3B4640] mb-2">
          Show in Quick Balance (pre-login)
        </div>
        <div className="border border-[#E2E6E2] rounded-[4px] divide-y divide-[#ECECEC]">
          {accounts.map((acc) => (
            <label
              key={acc.id}
              className="px-3.5 py-2.5 flex items-center justify-between text-xs cursor-pointer hover:bg-[#FAFAFA]"
            >
              <div>
                <div className="font-semibold text-[#1C2B23]">{acc.name}</div>
                <div className="font-mono-num text-[#5A645F]">
                  {acc.bsb} {acc.accountNumber}
                </div>
              </div>
              <input
                type="checkbox"
                checked={acc.quickBalanceEnabled}
                onChange={() => onToggleQuickBalanceAccount(acc.id)}
                className="w-4 h-4 accent-[#0A3B23] cursor-pointer"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="pt-2 flex items-center justify-end gap-2">
        {isLoggedIn ? (
          <button
            type="button"
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-[#1C2B23] bg-[#EFEFEF] hover:bg-[#E2E2E2] rounded-[4px] cursor-pointer"
          >
            Log out
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onLogOn();
              onClose();
            }}
            className="w-full py-2.5 text-sm font-semibold text-white bg-[#0A3B23] hover:bg-[#072B19] rounded-[4px] cursor-pointer"
          >
            Log on to St.George Internet Banking
          </button>
        )}
      </div>
    </div>
  );
}
