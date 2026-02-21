export const formatCurrency = (amount: number, currency = "INR") => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (date: Date | any, options?: Intl.DateTimeFormatOptions) => {
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  
  let dateToFormat: Date;
  if (date && typeof date.toDate === 'function') { // Firestore Timestamp
    dateToFormat = date.toDate();
  } else if (date instanceof Date) {
    dateToFormat = date;
  } else {
    return 'Invalid Date';
  }
  
  return new Intl.DateTimeFormat("en-IN", { ...defaultOptions, ...options }).format(dateToFormat);
};

export const getYYYYMMDD = (date: Date): string => {
  return date.toISOString().split('T')[0];
};
