import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  CreditCard,
  Headset,
  Loader2,
  Lock,
  MapPin,
  Plane,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AccountDetailPanel } from './components/AccountDetailPanel';
import { BranchAtmView } from './components/BranchAtmView';
import { CardlessCashView } from './components/CardlessCashView';
import { ConnectionErrorPage } from './components/ConnectionErrorPage';
import { DashboardScreen } from './components/DashboardScreen';
import { DigitalCardView } from './components/DigitalCardView';
import { PaymentsView } from './components/PaymentsView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallControls';
import { QuickBalanceSetupModal } from './components/QuickBalanceSetupModal';
import {
  InvitationsView,
  MessagesView,
  ServicesView,
} from './components/ServicesMessagesInvitations';
import { SplashScreen } from './components/SplashScreen';
import { StatementOfAccountView } from './components/StatementOfAccountView';
import { StGeorgeAppLogo } from './components/StGeorgeBrand';
import { SupportChatView } from './components/SupportChatView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { useActionFeedback } from './hooks/useActionFeedback';
import { useBackHandler } from './hooks/useNavigationHistory';
import { useConnectionGuard } from './hooks/usePWAInstall';
import { useSyncDocumentTheme } from './hooks/useTheme';
import { INITIAL_BANKING_STATE } from './data/initialBankingData';
import {
  ActiveTab,
  BankAccount,
  BankingState,
  DigitalCardState,
  Payee,
  SupportChatMessage,
  WelcomeToolModal,
} from './types/banking';
import {
  formatBsb,
  formatCurrency,
  formatTimestampNow,
  generateCashCode,
  generateDynamicCvv,
} from './utils/formatters';

import {
  loadBankingStateFromIndexedDB,
  loadInitialBankingStateSync,
  saveBankingStateSync,
  saveBankingStateToIndexedDB,
} from './utils/persistence';

type DesktopRightMode =
  | { kind: 'account'; accountId: string }
  | { kind: 'tab'; tab: Exclude<ActiveTab, 'accounts'> }
  | { kind: 'tool'; tool: Exclude<WelcomeToolModal, null> };

export default function App() {
  const initialLoadRef = useRef<{ state: BankingState; fromStorage: boolean } | null>(null);
  if (!initialLoadRef.current) {
    initialLoadRef.current = loadInitialBankingStateSync();
  }

  const [state, setRawState] = useState<BankingState>(initialLoadRef.current.state);
  const latestStateRef = useRef<BankingState>(state);
  latestStateRef.current = state;
  const hasMutatedRef = useRef(false);

  const setState = useCallback((updater: React.SetStateAction<BankingState>) => {
    hasMutatedRef.current = true;
    setRawState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      latestStateRef.current = next;
      saveBankingStateSync(next);
      void saveBankingStateToIndexedDB(next);
      return next;
    });
  }, []);

  const [activeTab, setActiveTab] = useState<ActiveTab>('accounts');
  const [welcomeTool, setWelcomeTool] = useState<WelcomeToolModal>(null);
  const [payFromAccountId, setPayFromAccountId] = useState<string | undefined>(undefined);
  const [desktopRight, setDesktopRight] = useState<DesktopRightMode>({
    kind: 'account',
    accountId: initialLoadRef.current.state.selectedAccountId,
  });
  const [mobileSubViewOpen, setMobileSubViewOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [desktopLoggingOn, setDesktopLoggingOn] = useState(false);
  const { notifySuccess, notifyError, notifyLoading } = useActionFeedback();

  useSyncDocumentTheme(state.themeMode || 'light');

  const { isOnline, isChecking, retryFeedback, checkConnection } = useConnectionGuard(() => {
    notifySuccess('Internet connection restored. Welcome back.');
  });

  useEffect(() => {
    if (initialLoadRef.current?.fromStorage) {
      saveBankingStateSync(latestStateRef.current);
      void saveBankingStateToIndexedDB(latestStateRef.current);
      return;
    }

    let cancelled = false;
    void loadBankingStateFromIndexedDB().then((idbState) => {
      if (cancelled || hasMutatedRef.current) return;
      if (idbState) {
        latestStateRef.current = idbState;
        setRawState(idbState);
        saveBankingStateSync(idbState);
      } else {
        saveBankingStateSync(latestStateRef.current);
        void saveBankingStateToIndexedDB(latestStateRef.current);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const flushState = () => {
      saveBankingStateSync(latestStateRef.current);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushState();
      }
    };
    window.addEventListener('pagehide', flushState);
    window.addEventListener('beforeunload', flushState);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushState);
      window.removeEventListener('beforeunload', flushState);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const unreadCount = state.messages.filter((m) => m.unread).length;
  const selectedAccount =
    state.accounts.find((a) => a.id === state.selectedAccountId) || state.accounts[0];

  const handleToggleQuickBalance = () => {
    setState((prev) => ({
      ...prev,
      quickBalanceVisible: !prev.quickBalanceVisible,
      quickBalanceUpdatedAt: !prev.quickBalanceVisible
        ? formatTimestampNow()
        : prev.quickBalanceUpdatedAt,
    }));
  };

  const handleRefreshQuickBalance = () => {
    setState((prev) => ({
      ...prev,
      quickBalanceUpdatedAt: formatTimestampNow(),
    }));
  };

  const handleLogOn = (targetAccountId?: string) => {
    const accId = targetAccountId || state.selectedAccountId || state.accounts[0].id;
    setState((prev) => ({
      ...prev,
      isLoggedIn: true,
      selectedAccountId: accId,
    }));
    setActiveTab('accounts');
    setWelcomeTool(null);
    setDesktopRight({ kind: 'account', accountId: accId });
    setMobileSubViewOpen(Boolean(targetAccountId));
  };

  const handleDesktopLogOn = (nextTab?: ActiveTab) => {
    if (desktopLoggingOn) return;
    setDesktopLoggingOn(true);
    notifyLoading('Signing in securely...');
    window.setTimeout(() => {
      handleLogOn();
      if (nextTab) {
        handleChangeTab(nextTab);
      }
      setDesktopLoggingOn(false);
      notifySuccess(`Signed in as ${state.customerName}.`);
    }, 380);
  };

  const handleLogout = () => {
    setState((prev) => ({
      ...prev,
      isLoggedIn: false,
    }));
    setActiveTab('accounts');
    setWelcomeTool(null);
    setMobileSubViewOpen(false);
  };

  const handleCloseWorkspaceSubView = () => {
    setMobileSubViewOpen(false);
    setActiveTab('accounts');
    setDesktopRight({ kind: 'account', accountId: state.selectedAccountId });
  };

  const handleCloseWelcomeTool = () => {
    const returnToTab = state.isLoggedIn && activeTab !== 'accounts' ? activeTab : null;
    setWelcomeTool(null);
    if (returnToTab) {
      setDesktopRight({ kind: 'tab', tab: returnToTab });
    } else {
      setMobileSubViewOpen(false);
      setDesktopRight({ kind: 'account', accountId: state.selectedAccountId });
    }
  };

  useBackHandler('app-logged-in', state.isLoggedIn, handleLogout);
  useBackHandler(
    'app-workspace-subview',
    state.isLoggedIn && (activeTab !== 'accounts' || (mobileSubViewOpen && !welcomeTool)),
    handleCloseWorkspaceSubView
  );
  useBackHandler('app-welcome-tool', Boolean(welcomeTool), handleCloseWelcomeTool);

  const handleSelectAccountInDashboard = (accountId: string) => {
    setState((prev) => ({
      ...prev,
      selectedAccountId: accountId,
    }));
    setActiveTab('accounts');
    setDesktopRight({ kind: 'account', accountId });
    setMobileSubViewOpen(true);
  };

  const handlePayFromAccount = (accountId: string) => {
    setPayFromAccountId(accountId);
    setActiveTab('payments');
    setDesktopRight({ kind: 'tab', tab: 'payments' });
    setMobileSubViewOpen(true);
  };

  const handleChangeTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab === 'accounts') {
      setDesktopRight({ kind: 'account', accountId: state.selectedAccountId });
      setMobileSubViewOpen(false);
    } else {
      setPayFromAccountId(undefined);
      setDesktopRight({ kind: 'tab', tab });
      setMobileSubViewOpen(true);
    }
  };

  const handleOpenWelcomeModal = (modal: WelcomeToolModal) => {
    setWelcomeTool(modal);
    if (modal) {
      setDesktopRight({ kind: 'tool', tool: modal });
      setMobileSubViewOpen(true);
    }
  };

  const handleOpenToolWhileLoggedIn = (tool: Exclude<WelcomeToolModal, null>) => {
    setWelcomeTool(tool);
    setDesktopRight({ kind: 'tool', tool });
    setMobileSubViewOpen(true);
  };

  const handleToggleQuickBalanceAccount = (accountId: string) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === accountId ? { ...acc, quickBalanceEnabled: !acc.quickBalanceEnabled } : acc
      ),
    }));
  };

  const handleUpdateQuickBalanceAccountSetting = (
    accountId: string,
    patch: Partial<Pick<BankAccount, 'quickBalanceEnabled' | 'showRecentTransactions' | 'showBarGraph'>>
  ) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === accountId ? { ...acc, ...patch } : acc
      ),
    }));
  };

  const handleAddFavouritePayee = (payee: Omit<Payee, 'id'>) => {
    setState((prev) => {
      const exists = prev.payees.some(
        (p) => p.name.toLowerCase() === payee.name.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        payees: [{ ...payee, id: `payee-${Date.now()}` }, ...prev.payees],
      };
    });
  };

  const handleCollectPayToMobile = ({
    mobileNumber,
    code,
    amount,
    accountName,
    bsb,
    accountNumber,
  }: {
    mobileNumber: string;
    code: string;
    amount: number;
    accountName: string;
    bsb: string;
    accountNumber: string;
  }) => {
    const nowLabel = formatTimestampNow();
    setState((prev) => {
      const targetAcc =
        prev.accounts.find((a) => a.bsb === bsb && a.accountNumber === accountNumber) ||
        prev.accounts[0];
      return {
        ...prev,
        quickBalanceUpdatedAt: nowLabel,
        accounts: prev.accounts.map((acc) =>
          acc.id === targetAcc.id
            ? {
                ...acc,
                balance: Number((acc.balance + amount).toFixed(2)),
                available: Number((acc.available + amount).toFixed(2)),
              }
            : acc
        ),
        transactions: [
          {
            id: `tx-ptm-${Date.now()}`,
            accountId: targetAcc.id,
            date: 'Just now',
            title: 'Pay to Mobile Collected',
            subtitle: `Mobile ${mobileNumber} · Code ${code}`,
            category: 'Transfer',
            amount,
            reference: `PTM-${code}`,
            receiptNo: `644231${Math.floor(1000000 + Math.random() * 9000000)}`,
            sentViaOsko: true,
            recipientName: `Pay to Mobile (${mobileNumber})`,
          },
          ...prev.transactions,
        ],
        messages: [
          {
            id: `msg-ptm-${Date.now()}`,
            title: `Pay to Mobile Collected: ${formatCurrency(amount)}`,
            body: `Your Pay to Mobile collection (Code ${code}) of ${formatCurrency(
              amount
            )} has been credited to ${targetAcc.name} (${targetAcc.bsb} ${targetAcc.accountNumber}).`,
            timestamp: 'Just now',
            unread: true,
            category: 'Payment',
          },
          ...prev.messages,
        ],
      };
    });
  };

  const handleExecutePayment: React.ComponentProps<typeof PaymentsView>['onExecutePayment'] = ({
    mode,
    fromAccountId,
    toAccountId,
    recipientName,
    recipientSubtitle,
    amount,
    reference,
    savePayee,
    bsb,
    accountNumber,
    payId,
    billerCode,
    crn,
    receiptNo,
  }) => {
    if (!Number.isFinite(amount) || amount < 450) return;
    const nowLabel = formatTimestampNow();
    setState((prev) => {
      const updatedAccounts = prev.accounts.map((acc) => {
        if (acc.id === fromAccountId) {
          return {
            ...acc,
            balance: Number((acc.balance - amount).toFixed(2)),
            available: Number((acc.available - amount).toFixed(2)),
            dailySpent: Math.min(acc.dailyLimit, Math.round(acc.dailySpent + amount)),
          };
        }
        if (mode === 'transfer' && toAccountId && acc.id === toAccountId) {
          return {
            ...acc,
            balance: Number((acc.balance + amount).toFixed(2)),
            available: Number((acc.available + amount).toFixed(2)),
          };
        }
        return acc;
      });

      const fromAcc = prev.accounts.find((a) => a.id === fromAccountId);
      const newTxs = [
        {
          id: `tx-${Date.now()}`,
          accountId: fromAccountId,
          date: 'Just now',
          title:
            mode === 'transfer'
              ? `Transfer to ${recipientName}`
              : mode === 'bpay'
              ? `BPAY: ${recipientName}`
              : `Paid ${recipientName}`,
          subtitle: recipientSubtitle,
          category: 'Transfer' as const,
          amount: -amount,
          reference,
          receiptNo,
          sentViaOsko: mode === 'pay',
          recipientName,
        },
        ...(mode === 'transfer' && toAccountId
          ? [
              {
                id: `tx-${Date.now()}-in`,
                accountId: toAccountId,
                date: 'Just now',
                title: `Transfer from ${fromAcc?.name || 'Account'}`,
                subtitle: `Internal Transfer · ${fromAcc?.bsb} ${fromAcc?.accountNumber}`,
                category: 'Transfer' as const,
                amount,
                reference,
                receiptNo,
                sentViaOsko: false,
                recipientName: fromAcc?.name,
              },
            ]
          : []),
      ];

      const updatedPayees =
        savePayee && mode !== 'transfer'
          ? [
              {
                id: `payee-${Date.now()}`,
                name: recipientName,
                bsb,
                accountNumber,
                payId,
                billerCode,
                crn,
                type:
                  mode === 'bpay'
                    ? ('bpay' as const)
                    : payId
                    ? ('payid' as const)
                    : ('bank' as const),
                favourite: true,
              },
              ...prev.payees,
            ]
          : prev.payees;

      const newMessage = {
        id: `msg-${Date.now()}`,
        title: `Payment sent: ${formatCurrency(amount)} to ${recipientName}`,
        body: `Your ${mode.toUpperCase()} payment of ${formatCurrency(amount)} from ${
          fromAcc?.name || 'your account'
        } (${fromAcc?.bsb} ${fromAcc?.accountNumber}) was processed successfully. Reference: ${reference}.`,
        timestamp: 'Just now',
        unread: true,
        category: 'Payment' as const,
      };

      return {
        ...prev,
        quickBalanceUpdatedAt: nowLabel,
        accounts: updatedAccounts,
        transactions: [...newTxs, ...prev.transactions],
        payees: updatedPayees,
        messages: [newMessage, ...prev.messages],
      };
    });
  };

  const handleUpdateDigitalCard = (patch: Partial<DigitalCardState>) => {
    setState((prev) => ({
      ...prev,
      digitalCard: {
        ...prev.digitalCard,
        ...patch,
      },
    }));
  };

  const handleRefreshCvv = () => {
    setState((prev) => ({
      ...prev,
      digitalCard: {
        ...prev.digitalCard,
        cvv: generateDynamicCvv(),
        dynamicCvvExpiry: Date.now() + 1000 * 60 * 60 * 4,
      },
    }));
  };

  const handleGenerateCashCode = (accountId: string, amount: number) => {
    if (!Number.isFinite(amount) || amount < 450) return;
    const newCode = {
      id: `cash-${Date.now()}`,
      code: generateCashCode(),
      amount,
      accountId,
      createdAt: formatTimestampNow(),
      expiresAt: Date.now() + 1000 * 60 * 60 * 3,
      status: 'Active' as const,
    };
    setState((prev) => ({
      ...prev,
      cardlessCashCodes: [newCode, ...prev.cardlessCashCodes],
    }));
  };

  const handleWithdrawWithCode = (codeId: string) => {
    setState((prev) => {
      const target = prev.cardlessCashCodes.find((c) => c.id === codeId);
      if (!target || target.status !== 'Active' || target.amount < 450) return prev;
      return {
        ...prev,
        quickBalanceUpdatedAt: formatTimestampNow(),
        accounts: prev.accounts.map((acc) =>
          acc.id === target.accountId
            ? {
                ...acc,
                balance: Number((acc.balance - target.amount).toFixed(2)),
                available: Number((acc.available - target.amount).toFixed(2)),
              }
            : acc
        ),
        transactions: [
          {
            id: `tx-atm-${Date.now()}`,
            accountId: target.accountId,
            date: 'Just now',
            title: 'St.George Cardless Cash ATM',
            subtitle: `Cash Code ${target.code} · Sydney Smart ATM`,
            category: 'ATM',
            amount: -target.amount,
            reference: `ATM-${target.code}`,
          },
          ...prev.transactions,
        ],
        cardlessCashCodes: prev.cardlessCashCodes.map((c) =>
          c.id === codeId ? { ...c, status: 'Used' } : c
        ),
      };
    });
  };

  const handleMarkMessageRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.id === id ? { ...m, unread: false } : m)),
    }));
  };

  const handleMarkAllMessagesRead = () => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => ({ ...m, unread: false })),
    }));
  };

  const handleAppendSupportMessages = (newMessages: SupportChatMessage[]) => {
    setState((prev) => ({
      ...prev,
      supportMessages: [...(prev.supportMessages || []), ...newMessages].slice(-40),
    }));
  };

  const handleClearSupportMessages = () => {
    setState((prev) => ({
      ...prev,
      supportMessages: [],
    }));
  };

  const renderRightWorkspaceContent = () => {
    // 1. If a specific welcome/shared tool is active (Transfer, Digital Card, Branch & ATM, Travel Offer, Profile, Notifications)
    if (desktopRight.kind === 'tool' || (!state.isLoggedIn && welcomeTool)) {
      const tool = desktopRight.kind === 'tool' ? desktopRight.tool : welcomeTool;
      if (tool === 'transfer') {
        return (
          <PaymentsView
            customerName={state.customerName}
            accounts={state.accounts}
            payees={state.payees}
            initialFromAccountId={payFromAccountId}
            onExecutePayment={handleExecutePayment}
            onCollectPayToMobile={handleCollectPayToMobile}
            onAddFavouritePayee={handleAddFavouritePayee}
          />
        );
      }
      if (tool === 'digital-card') {
        return (
          <DigitalCardView
            customerName={state.customerName}
            card={state.digitalCard}
            onUpdateCard={handleUpdateDigitalCard}
            onRefreshCvv={handleRefreshCvv}
            onBack={handleCloseWelcomeTool}
          />
        );
      }
      if (tool === 'statements') {
        return (
          <StatementOfAccountView
            customerName={state.customerName}
            account={selectedAccount}
            accounts={state.accounts}
            transactions={state.transactions}
            onSelectAccount={(accId) =>
              setState((prev) => ({ ...prev, selectedAccountId: accId }))
            }
            onBack={handleCloseWelcomeTool}
          />
        );
      }
      if (tool === 'branch-atm') {
        return (
          <BranchAtmView
            onOpenCardlessCash={() => {
              if (!state.isLoggedIn) handleLogOn();
              handleChangeTab('cash');
            }}
          />
        );
      }
      if (tool === 'notifications') {
        return (
          <MessagesView
            messages={state.messages}
            onMarkRead={handleMarkMessageRead}
            onMarkAllRead={handleMarkAllMessagesRead}
            onOpenSupport={() => handleOpenToolWhileLoggedIn('support')}
          />
        );
      }
      if (tool === 'support') {
        return (
          <SupportChatView
            customerName={state.customerName}
            accounts={state.accounts}
            selectedAccount={selectedAccount}
            transactions={state.transactions}
            digitalCardLocked={state.digitalCard.locked}
            travelNotice={state.travelNotice}
            messages={state.supportMessages || []}
            onAppendMessages={handleAppendSupportMessages}
            onClearMessages={handleClearSupportMessages}
            onBack={handleCloseWelcomeTool}
          />
        );
      }
      if (tool === 'profile') {
        return (
          <QuickBalanceSetupModal
            accounts={state.accounts}
            onUpdateAccountSetting={handleUpdateQuickBalanceAccountSetting}
            onClose={handleCloseWelcomeTool}
          />
        );
      }
      if (tool === 'travel-offer') {
        return (
          <div className="p-6 space-y-4 bg-white dark:bg-[#131C17] h-full overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0A3B23] dark:text-[#89CF29]">
                <Plane className="w-4 h-4 text-[#68AA14]" />
                <span>St.George Travel Offer</span>
              </div>
              <button
                type="button"
                onClick={handleCloseWelcomeTool}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#5A645F] dark:text-[#9AA8A0] cursor-pointer"
                aria-label="Close offer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#1C2B23] dark:text-[#ECF1ED]">
              Travelling? $50 on us + win a $10k holiday.
            </h2>
            <p className="text-sm text-[#4A554F] dark:text-[#A4B2AA] leading-relaxed">
              Apply for a new eligible St.George Amplify Signature, Amplify Platinum, or Vertigo Credit Card and spend $500 overseas within 90 days to receive $50 cashback plus automatic entry into the $10,000 holiday prize draw.
            </p>
            <div className="p-4 bg-[#F7FBF1] dark:bg-[#18261C] border border-[#DCE6D0] dark:border-[#2C4233] rounded-[4px] space-y-2 text-xs text-[#2C3832] dark:text-[#C5D1C9]">
              <div className="font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">Key Highlights for {state.customerName}</div>
              <p>· Zero St.George international transaction fees on eligible Amplify Signature cards</p>
              <p>· Complimentary overseas travel insurance when you pay for return flights on card</p>
              <p>· Instant Digital Card access in Apple Pay &amp; Google Wallet upon approval</p>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={desktopLoggingOn}
                onClick={() => handleDesktopLogOn('invitations')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#D71518] hover:bg-[#B01013] disabled:opacity-60 rounded-[4px] cursor-pointer disabled:cursor-not-allowed"
              >
                {desktopLoggingOn && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {desktopLoggingOn ? 'Signing in...' : `Continue as ${state.customerName}`}
                </span>
              </button>
              <button
                type="button"
                onClick={handleCloseWelcomeTool}
                className="px-4 py-2.5 text-sm font-medium text-[#1C2B23] dark:text-[#ECF1ED] bg-[#EFEFEF] dark:bg-[#233229] hover:bg-[#E2E2E2] dark:hover:bg-[#2C3F34] rounded-[4px] cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>
        );
      }
    }

    // 2. If logged out on Desktop and no tool is open, show clean St.George Welcome Overview Workspace
    if (!state.isLoggedIn) {
      const primary = state.accounts[0];
      return (
        <div className="p-6 lg:p-8 flex flex-col justify-between h-full bg-white dark:bg-[#131C17]">
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#ECECEC] dark:border-[#24332B]">
              <div className="flex items-center gap-3.5">
                <StGeorgeAppLogo className="w-12 h-12 rounded-xl shadow-xs" />
                <div>
                  <h2 className="font-display text-xl font-bold text-[#1C2B23] dark:text-[#ECF1ED]">
                    St.George Mobile &amp; Online Banking
                  </h2>
                  <p className="text-xs text-[#5A645F] dark:text-[#9AA8A0] mt-0.5">
                    {state.customerName} · BSB {formatBsb(primary.bsb)} · Account {primary.accountNumber}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <PWAInstallButton />
                <button
                  type="button"
                  disabled={desktopLoggingOn}
                  onClick={() => handleDesktopLogOn()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0A3B23] hover:bg-[#072B19] disabled:opacity-60 rounded-[4px] transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {desktopLoggingOn ? (
                    <Loader2 className="w-4 h-4 text-[#89CF29] animate-spin" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#89CF29]" />
                  )}
                  <span>{desktopLoggingOn ? 'Logging on...' : 'Log on'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleOpenWelcomeModal('transfer')}
                className="p-4 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] text-left hover:border-[#68AA14] hover:bg-[#F9FCF6] dark:hover:bg-[#1D2C23] transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-full border-2 border-[#1C2B23] dark:border-[#ECF1ED] flex items-center justify-center text-sm font-bold text-[#1C2B23] dark:text-[#ECF1ED]">
                    $
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#757D78] dark:text-[#8A9890] group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="mt-3 font-semibold text-sm text-[#1C2B23] dark:text-[#ECF1ED]">Transfer &amp; pay</div>
                <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0] mt-1">
                  Instant Osko PayID, BSB &amp; Account transfers, and BPAY bill payments.
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleOpenWelcomeModal('digital-card')}
                className="p-4 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] text-left hover:border-[#68AA14] hover:bg-[#F9FCF6] dark:hover:bg-[#1D2C23] transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <CreditCard className="w-7 h-7 text-[#0A3B23] dark:text-[#89CF29]" />
                  <ChevronRight className="w-4 h-4 text-[#757D78] dark:text-[#8A9890] group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="mt-3 font-semibold text-sm text-[#1C2B23] dark:text-[#ECF1ED]">Digital Card</div>
                <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0] mt-1">
                  View card number, refreshing dynamic CVV, and temporary card lock controls.
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleOpenWelcomeModal('branch-atm')}
                className="p-4 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] text-left hover:border-[#68AA14] hover:bg-[#F9FCF6] dark:hover:bg-[#1D2C23] transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <MapPin className="w-7 h-7 text-[#D71518]" />
                  <ChevronRight className="w-4 h-4 text-[#757D78] dark:text-[#8A9890] group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="mt-3 font-semibold text-sm text-[#1C2B23] dark:text-[#ECF1ED]">Branch &amp; ATM</div>
                <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0] mt-1">
                  Locate nearby St.George branches, 24hr Smart ATMs, and Cardless Cash points.
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleOpenWelcomeModal('notifications')}
                className="p-4 border border-[#E2E6E2] dark:border-[#26352C] dark:bg-[#17221C] rounded-[4px] text-left hover:border-[#68AA14] hover:bg-[#F9FCF6] dark:hover:bg-[#1D2C23] transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <Bell className="w-7 h-7 text-[#5A645F] dark:text-[#9AA8A0]" />
                  <span className="text-xs font-semibold text-[#D71518] dark:text-[#FF6B6E]">
                    {unreadCount} unread
                  </span>
                </div>
                <div className="mt-3 font-semibold text-sm text-[#1C2B23] dark:text-[#ECF1ED]">Alerts &amp; Messages</div>
                <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0] mt-1">
                  Deposit notifications, travel offers, and real-time security alerts.
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleOpenWelcomeModal('support')}
              className="w-full p-4 border border-[#DCE6D0] dark:border-[#2C4233] bg-[#F7FBF1] dark:bg-[#18261C] rounded-[4px] text-left hover:border-[#68AA14] hover:bg-[#EEF6E4] dark:hover:bg-[#203326] transition-all cursor-pointer group flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#0A3B23] dark:bg-[#1E5C3A] text-white flex items-center justify-center shrink-0">
                  <Headset className="w-5 h-5 text-[#89CF29]" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-[#1C2B23] dark:text-[#ECF1ED]">
                    St.George AI Customer Support
                  </div>
                  <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0] mt-0.5">
                    24/7 virtual banking assistant for balances, cards, PayID, and statements.
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#757D78] dark:text-[#8A9890] group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
          </div>

          <div className="mt-6 pt-4 border-t border-[#ECECEC] dark:border-[#24332B] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A645F] dark:text-[#9AA8A0]">
            <div className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#68AA14] dark:text-[#89CF29]" />
              <span>Protected by St.George Internet Banking Security Guarantee</span>
            </div>
            <span className="font-mono-num">Customer: {state.customerName} · 112879 417277531</span>
          </div>
        </div>
      );
    }

    // 3. Logged-in workspace views
    if (desktopRight.kind === 'tab') {
      if (desktopRight.tab === 'payments') {
        return (
          <PaymentsView
            customerName={state.customerName}
            accounts={state.accounts}
            payees={state.payees}
            initialFromAccountId={payFromAccountId}
            onExecutePayment={handleExecutePayment}
            onCollectPayToMobile={handleCollectPayToMobile}
            onAddFavouritePayee={handleAddFavouritePayee}
          />
        );
      }
      if (desktopRight.tab === 'cash') {
        return (
          <CardlessCashView
            accounts={state.accounts}
            codes={state.cardlessCashCodes}
            onGenerateCode={handleGenerateCashCode}
            onWithdrawWithCode={handleWithdrawWithCode}
          />
        );
      }
      if (desktopRight.tab === 'invitations') {
        return (
          <InvitationsView
            sentInvitations={state.sentInvitations}
            onSendInvitation={(email) =>
              setState((prev) => ({
                ...prev,
                sentInvitations: [email, ...(prev.sentInvitations || [])],
              }))
            }
            onOpenTravelOffer={() => handleOpenToolWhileLoggedIn('travel-offer')}
          />
        );
      }
      if (desktopRight.tab === 'services') {
        return (
          <ServicesView
            customerName={state.customerName}
            accounts={state.accounts}
            travelNotice={state.travelNotice}
            themeMode={state.themeMode || 'light'}
            onChangeThemeMode={(themeMode) =>
              setState((prev) => ({ ...prev, themeMode }))
            }
            onToggleTravelNotice={() =>
              setState((prev) => ({ ...prev, travelNotice: !prev.travelNotice }))
            }
            onToggleQuickBalanceAccount={handleToggleQuickBalanceAccount}
            onOpenQuickBalanceSetup={() => handleOpenToolWhileLoggedIn('profile')}
            onOpenDigitalCard={() => handleOpenToolWhileLoggedIn('digital-card')}
            onOpenBranchAtm={() => handleOpenToolWhileLoggedIn('branch-atm')}
            onOpenStatements={() => handleOpenToolWhileLoggedIn('statements')}
            onOpenSupport={() => handleOpenToolWhileLoggedIn('support')}
          />
        );
      }
      if (desktopRight.tab === 'messages') {
        return (
          <MessagesView
            messages={state.messages}
            onMarkRead={handleMarkMessageRead}
            onMarkAllRead={handleMarkAllMessagesRead}
            onOpenSupport={() => handleOpenToolWhileLoggedIn('support')}
          />
        );
      }
    }

    return (
      <AccountDetailPanel
        customerName={state.customerName}
        account={selectedAccount}
        transactions={state.transactions}
        onPayFromAccount={handlePayFromAccount}
        onOpenDigitalCard={() => handleOpenToolWhileLoggedIn('digital-card')}
        onOpenQuickBalanceSetup={() => handleOpenToolWhileLoggedIn('profile')}
        onOpenSupport={() => handleOpenToolWhileLoggedIn('support')}
        onBack={() => {
          setMobileSubViewOpen(false);
          setWelcomeTool(null);
          setActiveTab('accounts');
        }}
      />
    );
  };

  if (!isOnline) {
    return (
      <ConnectionErrorPage
        isChecking={isChecking}
        retryFeedback={retryFeedback}
        onRetry={() => {
          void checkConnection(true).then((connected) => {
            if (!connected) {
              notifyError('Still no internet connection. Please check your Wi-Fi or mobile data.');
            }
          });
        }}
      />
    );
  }

  return (
    <div className="h-dvh w-full bg-[#ECEFED] dark:bg-[#0B110E] lg:py-6 lg:px-6 flex flex-col overflow-hidden">
      <div className="w-full max-w-[1320px] mx-auto flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 lg:gap-5 items-center">
        {/* LEFT COLUMN: Exact St.George Mobile App Interface (Welcome Quick Balance OR Logged-in Accounts Dashboard) */}
        <section
          aria-label="St.George Bank Primary View"
          className={`lg:col-span-5 xl:col-span-4 w-full bg-white dark:bg-[#131C17] lg:rounded-[6px] lg:shadow-[0_6px_28px_rgba(12,35,22,0.12)] lg:border lg:border-[#D6DCD6] dark:lg:border-[#24332B] overflow-hidden flex-col h-full min-h-0 lg:h-[min(860px,100%)] ${
            mobileSubViewOpen ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {!state.isLoggedIn ? (
            <WelcomeScreen
              customerName={state.customerName}
              accounts={state.accounts}
              transactions={state.transactions}
              quickBalanceVisible={state.quickBalanceVisible}
              quickBalanceUpdatedAt={state.quickBalanceUpdatedAt}
              unreadCount={unreadCount}
              onToggleQuickBalance={handleToggleQuickBalance}
              onRefreshQuickBalance={handleRefreshQuickBalance}
              onSelectAccount={(accId) => handleLogOn(accId)}
              onOpenModal={handleOpenWelcomeModal}
              onLogOn={() => handleLogOn()}
            />
          ) : (
            <DashboardScreen
              customerName={state.customerName}
              firstName={state.firstName}
              accounts={state.accounts}
              selectedAccountId={state.selectedAccountId}
              activeTab={activeTab}
              unreadCount={unreadCount}
              onSelectAccount={handleSelectAccountInDashboard}
              onPayFromAccount={handlePayFromAccount}
              onChangeTab={handleChangeTab}
              onQuickPay={() => handlePayFromAccount(state.accounts[0].id)}
              onOpenFavourites={() => handlePayFromAccount(state.accounts[0].id)}
              onOpenDigitalCard={() => handleOpenToolWhileLoggedIn('digital-card')}
              onOpenBranchAtm={() => handleOpenToolWhileLoggedIn('branch-atm')}
              onOpenSupport={() => handleOpenToolWhileLoggedIn('support')}
              onLogout={handleLogout}
            />
          )}
        </section>

        {/* RIGHT COLUMN: Live Detail / Interactive Banking Workspace (Visible on Desktop OR when Mobile opens a sub-view) */}
        <section
          aria-label="St.George Banking Workspace"
          className={`lg:col-span-7 xl:col-span-8 w-full bg-white dark:bg-[#131C17] lg:rounded-[6px] lg:shadow-[0_6px_28px_rgba(12,35,22,0.12)] lg:border lg:border-[#D6DCD6] dark:lg:border-[#24332B] overflow-hidden flex-col h-full min-h-0 lg:h-[min(860px,100%)] ${
            mobileSubViewOpen ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Mobile Back Header when viewing a sub-screen (AccountDetailPanel renders its own Account details header) */}
          {mobileSubViewOpen && !(state.isLoggedIn && desktopRight.kind === 'account') && (
            <div className="lg:hidden shrink-0 bg-white dark:bg-[#131C17] border-b border-[#DCDCDC] dark:border-[#24332B] px-3 py-2 flex items-center justify-between z-30">
              <button
                type="button"
                onClick={() => {
                  if (welcomeTool) {
                    handleCloseWelcomeTool();
                  } else {
                    handleCloseWorkspaceSubView();
                  }
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D71518] dark:text-[#FF6B6E] min-h-[40px] px-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>
                  {welcomeTool && state.isLoggedIn && activeTab !== 'accounts'
                    ? 'Back'
                    : state.isLoggedIn
                    ? 'Accounts'
                    : 'Welcome'}
                </span>
              </button>
              <span className="text-xs font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">St.George Bank</span>
              <div className="w-16" />
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            {renderRightWorkspaceContent()}
          </div>
        </section>
      </div>

      {showSplash && <SplashScreen durationMs={3000} onComplete={() => setShowSplash(false)} />}
      <OfflineIndicator />
    </div>
  );
}
