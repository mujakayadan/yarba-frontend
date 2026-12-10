export interface FormatDateOptions {
  emptyText?: string;
  withTime?: boolean;
  localeOptions?: Intl.DateTimeFormatOptions;
}

const DEFAULT_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
};

/** Format an ISO or date string consistently across list, detail, and settings views. */
export const formatDate = (
  value: string | null | undefined,
  options: FormatDateOptions = {}
): string => {
  const { emptyText = '—', withTime = false, localeOptions } = options;
  if (!value) {
    return emptyText;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  if (withTime) {
    return parsed.toLocaleString(undefined, localeOptions);
  }

  return parsed.toLocaleDateString('en-US', localeOptions ?? DEFAULT_DATE_OPTIONS);
};

/** Format a YYYY-MM start/end pair for career history entries. */
export const formatDateRange = (
  startDate?: string,
  endDate?: string,
  current?: boolean
): string => {
  if (!startDate) return '';

  const formatYearMonth = (dateStr: string) => {
    const [year, month] = dateStr.split('-');
    if (!year || !month) return dateStr;
    const date = new Date(Number.parseInt(year, 10), Number.parseInt(month, 10) - 1);
    return Number.isNaN(date.getTime())
      ? dateStr
      : date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
  };

  const start = formatYearMonth(startDate);
  if (current) {
    return `${start} - Present`;
  }
  if (endDate) {
    return `${start} - ${formatYearMonth(endDate)}`;
  }
  return start;
};
