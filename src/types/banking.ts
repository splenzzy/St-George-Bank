export type AccountType = 'Complete Freedom' | 'Express Freedom' | 'Incentive Saver' | 'Maxi Saver';

export interface BankAccount {
  id: string;
  name: AccountType;
  bsb: string;
  accountNumber: string;
  balance: number;
  available: number;
  quickBalanceEnabled: boolean;
  showBarGraph?: boolean;
  showRecentTransactions?: boolean;
  dailyLimit: number;
  dailySpent: number;
  interestRate?: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  date: string;
  title: string;
  subtitle: string;
  category: 'Transfer' | 'Shopping' | 'Salary' | 'Dining' | 'Utilities' | 'ATM' | 'Interest';
  amount: number; // positive = credit, negative = debit
  reference?: string;
  pending?: boolean;
  receiptNo?: string;
  sentViaOsko?: boolean;
  isNewPayee?: boolean;
  recipientName?: string;
}

export interface Payee {
  id: string;
  name: string;
  bsb?: string;
  accountNumber?: string;
  payId?: string;
  billerCode?: string;
  crn?: string;
  type: 'bank' | 'payid' | 'bpay';
  favourite: boolean;
}

export interface BankMessage {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  unread: boolean;
  category: 'Alert' | 'Offer' | 'Payment' | 'Security';
}

export interface CardlessCashCode {
  id: string;
  code: string;
  amount: number;
  accountId: string;
  createdAt: string;
  expiresAt: number; // epoch ms
  status: 'Active' | 'Used' | 'Expired';
}

export interface DigitalCardState {
  cardNumber: string;
  expiry: string;
  cvv: string;
  dynamicCvvExpiry: number;
  locked: boolean;
  internationalPayments: boolean;
  onlineShopping: boolean;
  contactlessEnabled: boolean;
  dailyCardLimit: number;
}

export interface BranchAtmLocation {
  id: string;
  name: string;
  type: 'Branch & ATM' | 'ATM Only' | '24hr Smart ATM';
  address: string;
  suburb: string;
  state: string;
  postcode: string;
  distanceKm: number;
  hours: string;
  features: string[];
  openNow: boolean;
}

export type ActiveTab = 'accounts' | 'payments' | 'invitations' | 'cash' | 'services' | 'messages';
export type WelcomeToolModal =
  | null
  | 'transfer'
  | 'digital-card'
  | 'branch-atm'
  | 'travel-offer'
  | 'profile'
  | 'notifications'
  | 'statements'
  | 'support';

export interface SupportChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  model?: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface BankingState {
  customerName: string;
  firstName: string;
  customerNumber: string;
  isLoggedIn: boolean;
  quickBalanceVisible: boolean;
  quickBalanceUpdatedAt: string;
  accounts: BankAccount[];
  selectedAccountId: string;
  transactions: Transaction[];
  payees: Payee[];
  messages: BankMessage[];
  cardlessCashCodes: CardlessCashCode[];
  digitalCard: DigitalCardState;
  travelNotice?: boolean;
  sentInvitations?: string[];
  supportMessages?: SupportChatMessage[];
  themeMode?: ThemeMode;
}
