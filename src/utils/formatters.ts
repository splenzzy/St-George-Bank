export function formatCurrency(amount: number, showDecimals = true): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-AU', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
  return amount < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function formatBsb(bsb: string): string {
  const clean = bsb.replace(/\D/g, '');
  if (clean.length === 6) {
    return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  }
  return bsb;
}

export function formatAccountNumber(acc: string): string {
  return acc.replace(/\s+/g, '');
}

export function formatTimestampNow(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[now.getMonth()];
  const year = now.getFullYear();
  let hours = now.getHours();
  const mins = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${day} ${month} ${year}, ${hours}:${mins}${ampm}`;
}

export function generateCashCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function generateDynamicCvv(): string {
  return String(Math.floor(100 + Math.random() * 900));
}
