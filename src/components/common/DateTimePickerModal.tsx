import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TouchableWithoutFeedback,
} from 'react-native';
import colors from '../../constants/colors';
import emojis from '../../constants/emojis';
import { METRICS } from '../../constants/styles';
import { CloseIcon } from '../icons/CloseIcon';

// Month names and short names
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DAYS_OF_WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

// Generate a list of years from current year to 12 years in future
const currentSystemYear = new Date().getFullYear();
const YEARS = Array.from({ length: 12 }, (_, i) => currentSystemYear + i);

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
// All 60 minutes (00 to 59)
const MINUTES = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));

const parseCustomDate = (dateStr?: string): { year: number; month: number; day: number } | null => {
  if (!dateStr || !dateStr.trim()) return null;
  const clean = dateStr.trim();

  // Match Month Day, Year (e.g. "Sep 25, 2026", "September 25, 2026")
  const match = clean.match(/^([a-zA-Z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})?$/);
  if (match) {
    const mIdx = MONTHS_SHORT.findIndex((m) => m.toLowerCase() === match[1].slice(0, 3).toLowerCase());
    if (mIdx >= 0) {
      const day = parseInt(match[2], 10);
      const year = match[3] ? parseInt(match[3], 10) : new Date().getFullYear();
      return { year, month: mIdx, day };
    }
  }

  // Match ISO YYYY-MM-DD
  const isoMatch = clean.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
  if (isoMatch) {
    return {
      year: parseInt(isoMatch[1], 10),
      month: parseInt(isoMatch[2], 10) - 1,
      day: parseInt(isoMatch[3], 10),
    };
  }

  return null;
};

// ==========================================================
// 1. DATE PICKER MODAL WITH MONTH/YEAR DROPDOWN & CALENDAR
// ==========================================================
interface DatePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectDate: (formattedDate: string) => void;
  accentColor?: string;
  initialDate?: string;
  disablePastDates?: boolean;
}

export const DatePickerModal: React.FC<DatePickerModalProps> = ({
  visible,
  onClose,
  onSelectDate,
  accentColor = colors.TASKS_GLOW,
  initialDate,
  disablePastDates = true,
}) => {
  const now = new Date();
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth();
  const todayDate = now.getDate();

  const [currentYear, setCurrentYear] = useState(todayYear);
  const [currentMonth, setCurrentMonth] = useState(todayMonth);
  const [selectedDay, setSelectedDay] = useState<number>(todayDate);
  
  // 'calendar' | 'monthDropdown' | 'yearDropdown'
  const [viewMode, setViewMode] = useState<'calendar' | 'monthDropdown' | 'yearDropdown'>('calendar');

  const isYearPast = (year: number) => {
    if (!disablePastDates) return false;
    return year < todayYear;
  };

  const isMonthPast = (monthIdx: number, year: number = currentYear) => {
    if (!disablePastDates) return false;
    if (year < todayYear) return true;
    if (year === todayYear && monthIdx < todayMonth) return true;
    return false;
  };

  const isDayPast = (day: number, month: number = currentMonth, year: number = currentYear) => {
    if (!disablePastDates) return false;
    if (year < todayYear) return true;
    if (year === todayYear && month < todayMonth) return true;
    if (year === todayYear && month === todayMonth && day < todayDate) return true;
    return false;
  };

  // Reset or parse initial date when modal opens
  useEffect(() => {
    if (visible) {
      setViewMode('calendar');
      const today = new Date();
      const tYear = today.getFullYear();
      const tMonth = today.getMonth();
      const tDate = today.getDate();

      if (initialDate) {
        const parsed = parseCustomDate(initialDate);
        if (parsed) {
          if (!disablePastDates || !isDayPast(parsed.day, parsed.month, parsed.year)) {
            setCurrentYear(parsed.year);
            setCurrentMonth(parsed.month);
            setSelectedDay(parsed.day);
            return;
          }
        }
      }
      setCurrentYear(tYear);
      setCurrentMonth(tMonth);
      setSelectedDay(tDate);
    }
  }, [visible, initialDate, disablePastDates]);

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const startDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();

  const canGoPrevMonth = !disablePastDates || (
    currentYear > todayYear || (currentYear === todayYear && currentMonth > todayMonth)
  );

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const formatSelectedDate = (day: number, month: number, year: number) => {
    const d = new Date(year, month, day);
    const monthShort = d.toLocaleDateString('en-US', { month: 'short' });
    return `${monthShort} ${day}, ${year}`;
  };

  const handleConfirm = () => {
    const day = Math.min(selectedDay, daysInMonth);
    if (disablePastDates && isDayPast(day, currentMonth, currentYear)) {
      const today = new Date();
      const formatted = formatSelectedDate(today.getDate(), today.getMonth(), today.getFullYear());
      onSelectDate(formatted);
    } else {
      const formatted = formatSelectedDate(day, currentMonth, currentYear);
      onSelectDate(formatted);
    }
    onClose();
  };

  const handleQuickPreset = (type: 'today' | 'tomorrow' | 'nextWeek') => {
    const target = new Date();
    if (type === 'tomorrow') {
      target.setDate(target.getDate() + 1);
    } else if (type === 'nextWeek') {
      target.setDate(target.getDate() + 7);
    }
    const formatted = formatSelectedDate(
      target.getDate(),
      target.getMonth(),
      target.getFullYear()
    );
    onSelectDate(formatted);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={styles.modalCard}>
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Date</Text>
                <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                  <CloseIcon size={16} color={colors.TEXT_MUTED} />
                </TouchableOpacity>
              </View>

              {/* Quick Presets */}
              <View style={styles.presetsRow}>
                <TouchableOpacity
                  style={styles.presetChip}
                  onPress={() => handleQuickPreset('today')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.presetText}>Today</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetChip}
                  onPress={() => handleQuickPreset('tomorrow')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.presetText}>Tomorrow</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetChip}
                  onPress={() => handleQuickPreset('nextWeek')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.presetText}>+1 Week</Text>
                </TouchableOpacity>
              </View>

              {/* Month & Year Header with Dropdown Buttons */}
              <View style={styles.monthNavRow}>
                <TouchableOpacity
                  style={[styles.navBtn, !canGoPrevMonth && { opacity: 0.25 }]}
                  onPress={handlePrevMonth}
                  disabled={!canGoPrevMonth}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={[styles.navBtnText, !canGoPrevMonth && { color: colors.TEXT_MUTED }]}>‹</Text>
                </TouchableOpacity>

                <View style={styles.dropdownButtonsRow}>
                  {/* Month Dropdown Button */}
                  <TouchableOpacity
                    style={[
                      styles.dropdownTrigger,
                      viewMode === 'monthDropdown' && {
                        backgroundColor: accentColor + '25',
                        borderColor: accentColor,
                      },
                    ]}
                    onPress={() =>
                      setViewMode(viewMode === 'monthDropdown' ? 'calendar' : 'monthDropdown')
                    }
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dropdownTriggerText,
                        viewMode === 'monthDropdown' && { color: accentColor },
                      ]}
                    >
                      {MONTHS[currentMonth]} {emojis.DROPDOWN_ARROW}
                    </Text>
                  </TouchableOpacity>

                  {/* Year Dropdown Button */}
                  <TouchableOpacity
                    style={[
                      styles.dropdownTrigger,
                      viewMode === 'yearDropdown' && {
                        backgroundColor: accentColor + '25',
                        borderColor: accentColor,
                      },
                    ]}
                    onPress={() =>
                      setViewMode(viewMode === 'yearDropdown' ? 'calendar' : 'yearDropdown')
                    }
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dropdownTriggerText,
                        viewMode === 'yearDropdown' && { color: accentColor },
                      ]}
                    >
                      {currentYear} {emojis.DROPDOWN_ARROW}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.navBtn}
                  onPress={handleNextMonth}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.navBtnText}>›</Text>
                </TouchableOpacity>
              </View>

              {/* VIEW 1: MONTH SELECTION GRID (DROPDOWN) */}
              {viewMode === 'monthDropdown' && (
                <View style={styles.dropdownGridContainer}>
                  <Text style={styles.dropdownGridTitle}>Select Month</Text>
                  <View style={styles.monthsGrid}>
                    {MONTHS_SHORT.map((mShort, idx) => {
                      const isSelected = idx === currentMonth;
                      const isPast = isMonthPast(idx, currentYear);
                      return (
                        <TouchableOpacity
                          key={mShort}
                          disabled={isPast}
                          style={[
                            styles.monthSelectCell,
                            isSelected && {
                              backgroundColor: accentColor,
                              borderColor: accentColor,
                            },
                            isPast && { opacity: 0.25 },
                          ]}
                          onPress={() => {
                            if (isPast) return;
                            setCurrentMonth(idx);
                            setViewMode('calendar');
                          }}
                          activeOpacity={0.7}
                        >
                          <Text
                            style={[
                              styles.monthSelectText,
                              isSelected && { color: colors.WHITE, fontWeight: '700' },
                              isPast && { color: colors.TEXT_MUTED },
                            ]}
                          >
                            {mShort}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* VIEW 2: YEAR SELECTION LIST (DROPDOWN) */}
              {viewMode === 'yearDropdown' && (
                <View style={styles.dropdownGridContainer}>
                  <Text style={styles.dropdownGridTitle}>Select Year</Text>
                  <ScrollView style={styles.yearsScroll} showsVerticalScrollIndicator={false}>
                    <View style={styles.yearsGrid}>
                      {YEARS.map((y) => {
                        const isSelected = y === currentYear;
                        const isPast = isYearPast(y);
                        return (
                          <TouchableOpacity
                            key={y}
                            disabled={isPast}
                            style={[
                              styles.yearSelectCell,
                              isSelected && {
                                backgroundColor: accentColor,
                                borderColor: accentColor,
                              },
                              isPast && { opacity: 0.25 },
                            ]}
                            onPress={() => {
                              if (isPast) return;
                              setCurrentYear(y);
                              if (y === todayYear && currentMonth < todayMonth) {
                                setCurrentMonth(todayMonth);
                              }
                              setViewMode('calendar');
                            }}
                            activeOpacity={0.7}
                          >
                            <Text
                              style={[
                                styles.yearSelectText,
                                isSelected && { color: colors.WHITE, fontWeight: '700' },
                                isPast && { color: colors.TEXT_MUTED },
                              ]}
                            >
                              {y}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>
              )}

              {/* VIEW 3: STANDARD DAYS CALENDAR */}
              {viewMode === 'calendar' && (
                <>
                  {/* Days of Week Row */}
                  <View style={styles.daysHeaderRow}>
                    {DAYS_OF_WEEK.map((d) => (
                      <Text key={d} style={styles.dayOfWeekText}>
                        {d}
                      </Text>
                    ))}
                  </View>

                  {/* Calendar Grid */}
                  <View style={styles.calendarGrid}>
                    {/* Empty slots before 1st day of month */}
                    {Array.from({ length: startDayOfWeek }).map((_, i) => (
                      <View key={`empty-${i}`} style={styles.dayCell} />
                    ))}

                    {/* Day numbers */}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                      const dayNum = i + 1;
                      const isPast = isDayPast(dayNum, currentMonth, currentYear);
                      const isSelected = dayNum === selectedDay && !isPast;
                      const isToday =
                        dayNum === todayDate &&
                        currentMonth === todayMonth &&
                        currentYear === todayYear;

                      return (
                        <TouchableOpacity
                          key={dayNum}
                          disabled={isPast}
                          style={[
                            styles.dayCell,
                            isSelected && {
                              backgroundColor: accentColor,
                              borderRadius: 18,
                            },
                            isToday && !isSelected && {
                              borderWidth: 1.5,
                              borderColor: accentColor,
                              borderRadius: 18,
                            },
                            isPast && {
                              opacity: 0.25,
                            },
                          ]}
                          onPress={() => {
                            if (isPast) return;
                            setSelectedDay(dayNum);
                          }}
                          activeOpacity={0.6}
                        >
                          <Text
                            style={[
                              styles.dayNumText,
                              isSelected && { color: colors.WHITE, fontWeight: '700' },
                              isToday && !isSelected && { color: accentColor, fontWeight: '700' },
                              isPast && { color: colors.TEXT_MUTED },
                            ]}
                          >
                            {dayNum}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              {/* Footer Actions */}
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.confirmBtn, { backgroundColor: accentColor }]}
                  onPress={handleConfirm}
                  activeOpacity={0.8}
                >
                  <Text style={styles.confirmText}>Set Date</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

// ==========================================================
// 2. TIME PICKER MODAL WITH VERTICAL SCROLL COLUMNS (iOS-STYLE)
// ==========================================================
interface TimePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectTime: (formattedTime: string) => void;
  accentColor?: string;
  initialTime?: string;
}

export const TimePickerModal: React.FC<TimePickerModalProps> = ({
  visible,
  onClose,
  onSelectTime,
  accentColor = colors.TASKS_GLOW,
  initialTime,
}) => {
  const [selectedHour, setSelectedHour] = useState<number>(9);
  const [selectedMinute, setSelectedMinute] = useState<string>('00');
  const [selectedPeriod, setSelectedPeriod] = useState<'AM' | 'PM'>('AM');

  // Parse initial time or set default
  useEffect(() => {
    if (visible) {
      if (initialTime) {
        const match = initialTime.match(/(\d+):(\d+)\s*(AM|PM)?/i);
        if (match) {
          const h = parseInt(match[1], 10);
          const m = match[2].padStart(2, '0');
          const p = (match[3] ? match[3].toUpperCase() : 'AM') as 'AM' | 'PM';
          setSelectedHour(h || 9);
          setSelectedMinute(MINUTES.includes(m) ? m : m);
          setSelectedPeriod(p === 'PM' ? 'PM' : 'AM');
          return;
        }
      }
      const now = new Date();
      let h = now.getHours();
      const p = h >= 12 ? 'PM' : 'AM';
      h = h % 12;
      if (h === 0) h = 12;
      setSelectedHour(h);
      setSelectedMinute('00');
      setSelectedPeriod(p);
    }
  }, [visible, initialTime]);

  const handleConfirm = () => {
    const formatted = `${selectedHour}:${selectedMinute} ${selectedPeriod}`;
    onSelectTime(formatted);
    onClose();
  };

  const handlePreset = (h: number, m: string, p: 'AM' | 'PM') => {
    setSelectedHour(h);
    setSelectedMinute(m);
    setSelectedPeriod(p);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={styles.modalCard}>
              {/* Header */}
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Time</Text>
                <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                  <CloseIcon size={16} color={colors.TEXT_MUTED} />
                </TouchableOpacity>
              </View>

              {/* Time Preview Display */}
              <View style={[styles.timePreviewBox, { borderColor: accentColor + '40' }]}>
                <Text style={[styles.timePreviewText, { color: accentColor }]}>
                  {selectedHour}:{selectedMinute} {selectedPeriod}
                </Text>
              </View>

              {/* Quick Presets Grid (2x2) */}
              <View style={styles.timePresetsGrid}>
                <TouchableOpacity
                  style={[
                    styles.timePresetBtn,
                    selectedHour === 9 && selectedMinute === '00' && selectedPeriod === 'AM'
                      ? { borderColor: accentColor, backgroundColor: accentColor + '20' }
                      : null,
                  ]}
                  onPress={() => handlePreset(9, '00', 'AM')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.timePresetText}>{`${emojis.SUNRISE} 9:00 AM`}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.timePresetBtn,
                    selectedHour === 1 && selectedMinute === '00' && selectedPeriod === 'PM'
                      ? { borderColor: accentColor, backgroundColor: accentColor + '20' }
                      : null,
                  ]}
                  onPress={() => handlePreset(1, '00', 'PM')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.timePresetText}>{`${emojis.SUN} 1:00 PM`}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.timePresetBtn,
                    selectedHour === 6 && selectedMinute === '00' && selectedPeriod === 'PM'
                      ? { borderColor: accentColor, backgroundColor: accentColor + '20' }
                      : null,
                  ]}
                  onPress={() => handlePreset(6, '00', 'PM')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.timePresetText}>{`${emojis.SUNSET} 6:00 PM`}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.timePresetBtn,
                    selectedHour === 9 && selectedMinute === '00' && selectedPeriod === 'PM'
                      ? { borderColor: accentColor, backgroundColor: accentColor + '20' }
                      : null,
                  ]}
                  onPress={() => handlePreset(9, '00', 'PM')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.timePresetText}>{`${emojis.MOON} 9:00 PM`}</Text>
                </TouchableOpacity>
              </View>

              {/* iOS-STYLE VERTICAL 3-COLUMN PICKER */}
              <View style={styles.wheelColumnsContainer}>
                {/* Column 1: Hour */}
                <View style={styles.wheelColumn}>
                  <Text style={styles.wheelColumnHeader}>HOUR</Text>
                  <View style={styles.columnBox}>
                    <ScrollView
                      style={styles.wheelScrollView}
                      showsVerticalScrollIndicator={false}
                      contentContainerStyle={styles.wheelScrollContent}
                    >
                      {HOURS.map((h) => {
                        const isSelected = h === selectedHour;
                        return (
                          <TouchableOpacity
                            key={`hour-${h}`}
                            style={[
                              styles.wheelItem,
                              isSelected && {
                                backgroundColor: accentColor,
                              },
                            ]}
                            onPress={() => setSelectedHour(h)}
                            activeOpacity={0.7}
                          >
                            <Text
                              style={[
                                styles.wheelItemText,
                                isSelected && { color: colors.WHITE, fontWeight: '800', fontSize: 16 },
                              ]}
                            >
                              {h}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                </View>

                {/* Column Divider Colon */}
                <View style={styles.wheelDividerCol}>
                  <Text style={[styles.wheelDividerText, { color: accentColor }]}>:</Text>
                </View>

                {/* Column 2: Minute */}
                <View style={styles.wheelColumn}>
                  <Text style={styles.wheelColumnHeader}>MIN</Text>
                  <View style={styles.columnBox}>
                    <ScrollView
                      style={styles.wheelScrollView}
                      showsVerticalScrollIndicator={false}
                      contentContainerStyle={styles.wheelScrollContent}
                    >
                      {MINUTES.map((m) => {
                        const isSelected = m === selectedMinute;
                        return (
                          <TouchableOpacity
                            key={`min-${m}`}
                            style={[
                              styles.wheelItem,
                              isSelected && {
                                backgroundColor: accentColor,
                              },
                            ]}
                            onPress={() => setSelectedMinute(m)}
                            activeOpacity={0.7}
                          >
                            <Text
                              style={[
                                styles.wheelItemText,
                                isSelected && { color: colors.WHITE, fontWeight: '800', fontSize: 16 },
                              ]}
                            >
                              {m}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                </View>

                {/* Column 3: Period (AM / PM) */}
                <View style={[styles.wheelColumn, { flex: 0.9 }]}>
                  <Text style={styles.wheelColumnHeader}>PERIOD</Text>
                  <View style={[styles.columnBox, styles.periodColBox]}>
                    <TouchableOpacity
                      style={[
                        styles.periodBtn,
                        selectedPeriod === 'AM' && {
                          backgroundColor: accentColor,
                          borderColor: accentColor,
                        },
                      ]}
                      onPress={() => setSelectedPeriod('AM')}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.periodBtnText,
                          selectedPeriod === 'AM' && { color: colors.WHITE, fontWeight: '800' },
                        ]}
                      >
                        AM
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.periodBtn,
                        selectedPeriod === 'PM' && {
                          backgroundColor: accentColor,
                          borderColor: accentColor,
                        },
                      ]}
                      onPress={() => setSelectedPeriod('PM')}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.periodBtnText,
                          selectedPeriod === 'PM' && { color: colors.WHITE, fontWeight: '800' },
                        ]}
                      >
                        PM
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.confirmBtn, { backgroundColor: accentColor }]}
                  onPress={handleConfirm}
                  activeOpacity={0.8}
                >
                  <Text style={styles.confirmText}>Set Time</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

// ==========================================================
// 3. SEPARATE DATE & TIME BUTTON SELECTOR TRIGGER
// ==========================================================
interface DateTimeSelectorProps {
  date?: string;
  time?: string;
  onChangeDate: (date: string) => void;
  onChangeTime: (time: string) => void;
  accentColor?: string;
  dateLabel?: string;
  timeLabel?: string;
  showTime?: boolean;
  disablePastDates?: boolean;
}

export const DateTimeSelector: React.FC<DateTimeSelectorProps> = ({
  date,
  time,
  onChangeDate,
  onChangeTime,
  accentColor = colors.TASKS_GLOW,
  dateLabel = 'Date',
  timeLabel = 'Time',
  showTime = true,
  disablePastDates = true,
}) => {
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [timeModalOpen, setTimeModalOpen] = useState(false);

  return (
    <View style={styles.selectorContainer}>
      {/* Date Trigger */}
      <View style={styles.triggerWrapper}>
        <Text style={styles.selectorLabel}>{dateLabel}</Text>
        <TouchableOpacity
          style={[
            styles.triggerBtn,
            date ? { borderColor: accentColor + '60', backgroundColor: colors.MODAL_ROW_BG } : null,
          ]}
          onPress={() => setDateModalOpen(true)}
          activeOpacity={0.7}
        >
          <Text
            style={[styles.triggerText, date ? { color: colors.WHITE, fontWeight: '600' } : null]}
            numberOfLines={1}
          >
            {date ? `${emojis.CALENDAR} ${date}` : `${emojis.CALENDAR} Select Date`}
          </Text>
          {date ? (
            <TouchableOpacity
              onPress={() => onChangeDate('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <CloseIcon size={14} color={colors.TEXT_MUTED} />
            </TouchableOpacity>
          ) : null}
        </TouchableOpacity>
      </View>

      {/* Time Trigger (Optional) */}
      {showTime && (
        <View style={styles.triggerWrapper}>
          <Text style={styles.selectorLabel}>{timeLabel}</Text>
          <TouchableOpacity
            style={[
              styles.triggerBtn,
              time ? { borderColor: accentColor + '60', backgroundColor: colors.MODAL_ROW_BG } : null,
            ]}
            onPress={() => setTimeModalOpen(true)}
            activeOpacity={0.7}
          >
            <Text
              style={[styles.triggerText, time ? { color: colors.WHITE, fontWeight: '600' } : null]}
              numberOfLines={1}
            >
              {time ? `${emojis.CLOCK} ${time}` : `${emojis.CLOCK} Select Time`}
            </Text>
            {time ? (
              <TouchableOpacity
                onPress={() => onChangeTime('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <CloseIcon size={14} color={colors.TEXT_MUTED} />
              </TouchableOpacity>
            ) : null}
          </TouchableOpacity>
        </View>
      )}

      {/* Modals */}
      <DatePickerModal
        visible={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        onSelectDate={onChangeDate}
        accentColor={accentColor}
        initialDate={date}
        disablePastDates={disablePastDates}
      />

      <TimePickerModal
        visible={timeModalOpen}
        onClose={() => setTimeModalOpen(false)}
        onSelectTime={onChangeTime}
        accentColor={accentColor}
        initialTime={time}
      />
    </View>
  );
};

// ==========================================================
// STYLES
// ==========================================================
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.BLACK_TRANSPARENT_75,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusLg,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
    shadowColor: colors.BLACK,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.WHITE,
  },
  closeBtn: {
    padding: 6,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  presetChip: {
    flex: 1,
    backgroundColor: colors.MODAL_ROW_BG,
    paddingVertical: 8,
    borderRadius: METRICS.radiusSm,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },

  // Month & Year Nav Row
  monthNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dropdownButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  dropdownTrigger: {
    backgroundColor: colors.MODAL_ROW_BG,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: METRICS.radiusSm,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  dropdownTriggerText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.WHITE,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnText: {
    fontSize: 20,
    color: colors.WHITE,
    lineHeight: 22,
  },

  // Dropdown Overlays (Month / Year)
  dropdownGridContainer: {
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  dropdownGridTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.TEXT_MUTED,
    textTransform: 'uppercase',
    marginBottom: 10,
    textAlign: 'center',
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  monthSelectCell: {
    width: '22%',
    paddingVertical: 10,
    borderRadius: METRICS.radiusSm,
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthSelectText: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    fontWeight: '600',
  },
  yearsScroll: {
    maxHeight: 180,
  },
  yearsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  yearSelectCell: {
    width: '30%',
    paddingVertical: 10,
    borderRadius: METRICS.radiusSm,
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearSelectText: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    fontWeight: '600',
  },

  // Days Calendar Grid
  daysHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  dayOfWeekText: {
    width: 36,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: colors.TEXT_MUTED,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  dayCell: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  dayNumText: {
    fontSize: 14,
    color: colors.WHITE,
    fontWeight: '500',
  },

  // Time Picker Styling
  timePreviewBox: {
    backgroundColor: colors.MODAL_ROW_BG,
    paddingVertical: 10,
    borderRadius: METRICS.radiusMd,
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
  },
  timePreviewText: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 1,
  },
  timePresetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  timePresetBtn: {
    flex: 1,
    minWidth: '46%',
    backgroundColor: colors.MODAL_ROW_BG,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: METRICS.radiusSm,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    alignItems: 'center',
  },
  timePresetText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },

  // Wheel Columns (iOS Style)
  wheelColumnsContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'center',
    gap: 6,
  },
  wheelColumn: {
    flex: 1,
    alignItems: 'center',
  },
  wheelColumnHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.TEXT_MUTED,
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  columnBox: {
    width: '100%',
    height: 150,
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    overflow: 'hidden',
  },
  periodColBox: {
    padding: 8,
    justifyContent: 'center',
    gap: 10,
  },
  wheelScrollView: {
    width: '100%',
    height: '100%',
  },
  wheelScrollContent: {
    alignItems: 'center',
    paddingVertical: 6,
    gap: 4,
  },
  wheelItem: {
    width: '84%',
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: METRICS.radiusSm,
  },
  wheelItemText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },
  wheelDividerCol: {
    width: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 18,
  },
  wheelDividerText: {
    fontSize: 22,
    fontWeight: '800',
  },
  periodBtn: {
    flex: 1,
    borderRadius: METRICS.radiusSm,
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.TEXT_MUTED,
  },

  // Modal Actions
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    borderRadius: METRICS.radiusMd,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },
  confirmBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: METRICS.radiusMd,
    alignItems: 'center',
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.WHITE,
  },

  // Trigger Button
  selectorContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
    marginBottom: 6,
  },
  triggerWrapper: {
    flex: 1,
  },
  selectorLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
    marginBottom: 6,
  },
  triggerBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.BORDER_ROW,
  },
  triggerText: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    fontWeight: '500',
    flex: 1,
    marginRight: 4,
  },
});
