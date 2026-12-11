import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenHeader } from '../components/ScreenHeader';
import { EmptyState } from '../components/EmptyState';
import { DiscardConfirmationModal } from '../components/common/DiscardConfirmationModal';
import { AddButton } from '../components/AddButton';
import { EventIcon } from '../components/icons/EventIcon';
import { TrashIcon } from '../components/icons/TrashIcon';
import { SearchBar } from '../components/common/SearchBar';
import { CreateEventModal } from '../components/forms/CreateEventModal';
import { useSpaces } from '../context/SpacesContext';
import { StorageService } from '../services/storage';
import { formatAuthorAttribution } from '../utils/authorLabel';
import { EventItem } from '../types';
import { toTimestamp, toMidnightTs } from '../utils/dateTime';
import colors from '../constants/colors';
import emojis from '../constants/emojis';
import { commonStyles, METRICS } from '../constants/styles';

interface EventsScreenProps {
  onBack: () => void;
  openCreateDirectly?: boolean;
}

type EventFilter = 'all' | 'upcoming' | 'past';

export const EventsScreen: React.FC<EventsScreenProps> = ({
  onBack,
  openCreateDirectly = false,
}) => {
  const insets = useSafeAreaInsets();
  const { activeSpace, activeSpaceId, currentUser, buildItemAuthor, buildEditorAuthor } = useSpaces();
  const [events, setEvents] = useState<EventItem[]>(() => StorageService.getEventsSync() || []);
  const [loading, setLoading] = useState<boolean>(() => !StorageService.getEventsSync());
  const [modalVisible, setModalVisible] = useState(openCreateDirectly);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, title: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<EventFilter>('all');

  useEffect(() => {
    loadEvents();
    const unsub = StorageService.subscribe(() => {
      loadEvents();
    });
    return () => unsub();
  }, []);

  const loadEvents = async () => {
    const list = await StorageService.getEvents();
    setEvents(list);
    setLoading(false);
  };

  const handleSaveEvent = async (eventData: Partial<EventItem>) => {
    const baseUpdatedAt = editingEvent ? editingEvent.updatedAt ?? editingEvent.createdAt : undefined;
    const toSave: EventItem = {
      ...(eventData as EventItem),
      spaceId: eventData.spaceId || activeSpaceId,
      createdBy: buildItemAuthor(eventData.createdBy || editingEvent?.createdBy),
      updatedBy: editingEvent ? buildEditorAuthor() : undefined,
      updatedAt: editingEvent ? Date.now() : undefined,
    };
    const updated = await StorageService.saveEvent(toSave, baseUpdatedAt);
    setEvents(updated);
    setEditingEvent(null);
  };

  const handleDeleteEvent = (id: string, title: string) => {
    setItemToDelete({ id, title });
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      const updated = await StorageService.deleteEvent(itemToDelete.id);
      setEvents(updated);
      setItemToDelete(null);
    }
  };

  const spaceEvents = events.filter((e) => (e.spaceId || 'personal') === activeSpaceId);

  const filteredEvents = spaceEvents.filter((item) => {
    // Filter tab logic
    if (filter !== 'all') {
      const now = Date.now();
      const itemTs = toTimestamp(item.date, item.time) ?? toMidnightTs(item.date);
      if (itemTs !== null) {
        if (filter === 'upcoming' && itemTs < now) return false;
        if (filter === 'past' && itemTs >= now) return false;
      }
    }

    // Search query matching
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matchTitle = item.title?.toLowerCase().includes(q);
      const matchLocation = item.location?.toLowerCase().includes(q);
      const matchNotes = item.notes?.toLowerCase().includes(q);
      const matchDate = item.date?.toLowerCase().includes(q);
      if (!matchTitle && !matchLocation && !matchNotes && !matchDate) {
        return false;
      }
    }

    return true;
  });

  return (
    <View style={[commonStyles.screenContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScreenHeader
        title="Events"
        accentColor={colors.EVENTS_GLOW}
        onBack={onBack}
      />

      {activeSpace.type !== 'personal' && (
        <View
          style={[
            styles.spaceBanner,
            {
              backgroundColor: (activeSpace.color || colors.EVENTS_GLOW) + '15',
              borderColor: (activeSpace.color || colors.EVENTS_GLOW) + '40',
            },
          ]}
        >
          <Text style={styles.spaceBannerEmoji}>{activeSpace.icon}</Text>
          <Text
            style={[
              styles.spaceBannerText,
              { color: activeSpace.color || colors.EVENTS_GLOW },
            ]}
          >
            {activeSpace.name} ({activeSpace.type === 'shared' ? 'Shared Circle' : 'Cloud Synced'})
          </Text>
        </View>
      )}

      {/* Search Bar */}
      {spaceEvents.length > 0 && (
        <View style={styles.searchContainer}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={`Search ${activeSpace.name} events...`}
          />
        </View>
      )}

      {/* Filter Tabs */}
      {spaceEvents.length > 0 && (
        <View style={styles.filterRow}>
          {(['all', 'upcoming', 'past'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.filterTab,
                filter === tab && {
                  backgroundColor: colors.EVENTS_GLOW + '25',
                  borderColor: colors.EVENTS_GLOW,
                },
              ]}
              onPress={() => setFilter(tab)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterTabText,
                  filter === tab && { color: colors.EVENTS_GLOW, fontWeight: '700' },
                ]}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer} />
      ) : spaceEvents.length === 0 ? (
        <EmptyState
          icon={<EventIcon size={72} day={new Date().getDate()} />}
          title={activeSpace.type === 'shared' ? `No events in ${activeSpace.name}` : 'No events scheduled'}
          description={
            activeSpace.type === 'shared'
              ? `Keep track of group gatherings, trips, and scheduled plans for ${activeSpace.name}.`
              : 'Keep track of meetings, key milestones, gatherings, and scheduled plans.'
          }
          buttonLabel="Schedule an Event"
          accentColor={activeSpace.color || colors.EVENTS_GLOW}
          onAction={() => {
            setEditingEvent(null);
            setModalVisible(true);
          }}
        />
      ) : filteredEvents.length === 0 ? (
        <View style={styles.noResultsContainer}>
          <Text style={styles.noResultsText}>
            {searchQuery.trim()
              ? `No events matching "${searchQuery}"`
              : `No ${filter} events found`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredEvents}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.eventCard}
              activeOpacity={0.7}
              onPress={() => {
                setEditingEvent(item);
                setModalVisible(true);
              }}
            >
              {/* Date Box */}
              <View style={styles.dateBadge}>
                <Text style={styles.dateLabel}>{item.date}</Text>
                {item.time ? <Text style={styles.timeLabel}>{item.time}</Text> : null}
              </View>

              {/* Event Content */}
              <View style={styles.eventDetails}>
                <Text style={styles.eventTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                {item.location ? (
                  <Text style={styles.locationText} numberOfLines={1}>
                    {emojis.PIN_LOCATION} {item.location}
                  </Text>
                ) : null}
                {item.notes ? (
                  <Text style={styles.notesSnippet} numberOfLines={2}>
                    {item.notes}
                  </Text>
                ) : null}
                {(() => {
                  const label = formatAuthorAttribution(item.createdBy, item.updatedBy, currentUser?.uid);
                  return label ? (
                    <View style={styles.authorBadge}>
                      <Text style={styles.authorBadgeText}>{emojis.USER} {label}</Text>
                    </View>
                  ) : null;
                })()}
              </View>

              {/* Delete */}
              <TouchableOpacity
                onPress={() => handleDeleteEvent(item.id, item.title)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.deleteBtn}
              >
                <TrashIcon size={18} color={colors.TEXT_MUTED} />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      )}

      {/* Floating Action Button */}
      {!loading && spaceEvents.length > 0 && (
        <View style={styles.fabContainer}>
          <AddButton
            onPress={() => {
              setEditingEvent(null);
              setModalVisible(true);
            }}
            size={70}
            colorType="events"
          />
        </View>
      )}

      <CreateEventModal
        visible={modalVisible}
        initialData={editingEvent}
        onClose={() => {
          setModalVisible(false);
          setEditingEvent(null);
        }}
        onSave={handleSaveEvent}
      />

      <DiscardConfirmationModal
        visible={!!itemToDelete}
        title="Delete Event"
        message={itemToDelete ? `Are you sure you want to delete event "${itemToDelete.title}"?` : ''}
        icon={<TrashIcon size={28} color={colors.NOTIFICATION_RED} />}
        keepEditingText="Cancel"
        discardText="Delete"
        onKeepEditing={() => setItemToDelete(null)}
        onDiscard={confirmDelete}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    zIndex: 10,
  },
  searchContainer: {
    paddingHorizontal: METRICS.paddingHorizontal,
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: METRICS.paddingHorizontal,
    gap: 8,
    marginBottom: 14,
  },
  filterTab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: METRICS.radiusSm,
    backgroundColor: colors.CANCEL_BUTTON_BG,
    borderWidth: 1,
    borderColor: colors.TRANSPARENT,
  },
  filterTabText: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: METRICS.paddingHorizontal,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 12,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    padding: 16,
  },
  dateBadge: {
    backgroundColor: colors.EVENTS_GLOW + '20',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: METRICS.radiusSm,
    borderWidth: 1,
    borderColor: colors.EVENTS_GLOW + '45',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
    marginRight: 14,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.EVENTS_GLOW,
    textAlign: 'center',
  },
  timeLabel: {
    fontSize: 11,
    color: colors.WHITE,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  eventDetails: {
    flex: 1,
    marginRight: 8,
  },
  eventTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.WHITE,
    marginBottom: 4,
  },
  locationText: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
    marginBottom: 2,
  },
  notesSnippet: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    marginTop: 2,
  },
  authorBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  authorBadgeText: {
    fontSize: 11,
    color: colors.TEXT_MUTED,
    fontWeight: '600',
  },
  spaceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginHorizontal: METRICS.paddingHorizontal,
    marginBottom: 10,
    gap: 8,
  },
  spaceBannerEmoji: {
    fontSize: 16,
  },
  spaceBannerText: {
    fontSize: 13,
    fontWeight: '700',
  },
  deleteBtn: {
    padding: 4,
  },
  noResultsContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginTop: 40,
  },
  noResultsText: {
    color: colors.TEXT_MUTED,
    fontSize: 15,
    textAlign: 'center',
  },
});
