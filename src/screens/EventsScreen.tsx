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
import { CreateEventModal } from '../components/forms/CreateEventModal';
import { StorageService } from '../services/storage';
import { EventItem } from '../types';
import colors from '../constants/colors';
import { commonStyles, METRICS } from '../constants/styles';

interface EventsScreenProps {
  onBack: () => void;
  openCreateDirectly?: boolean;
}

export const EventsScreen: React.FC<EventsScreenProps> = ({
  onBack,
  openCreateDirectly = false,
}) => {
  const insets = useSafeAreaInsets();
  const [events, setEvents] = useState<EventItem[]>(() => StorageService.getEventsSync() || []);
  const [loading, setLoading] = useState<boolean>(() => !StorageService.getEventsSync());
  const [modalVisible, setModalVisible] = useState(openCreateDirectly);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, title: string } | null>(null);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    const list = await StorageService.getEvents();
    setEvents(list);
    setLoading(false);
  };

  const handleSaveEvent = async (eventData: Partial<EventItem>) => {
    const updated = await StorageService.saveEvent(eventData as EventItem);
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

  return (
    <View style={[commonStyles.screenContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScreenHeader
        title="Events"
        accentColor={colors.EVENTS_GLOW}
        onBack={onBack}
      />

      {loading ? (
        <View style={styles.loadingContainer} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<EventIcon size={72} day={new Date().getDate()} />}
          title="No events scheduled"
          description="Keep track of meetings, key milestones, gatherings, and scheduled plans."
          buttonLabel="Schedule an Event"
          accentColor={colors.EVENTS_GLOW}
          onAction={() => {
            setEditingEvent(null);
            setModalVisible(true);
          }}
        />
      ) : (
        <FlatList
          data={events}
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
                    📍 {item.location}
                  </Text>
                ) : null}
                {item.notes ? (
                  <Text style={styles.notesSnippet} numberOfLines={2}>
                    {item.notes}
                  </Text>
                ) : null}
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
      {!loading && events.length > 0 && (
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
  listContent: {
    paddingHorizontal: METRICS.paddingHorizontal,
    paddingTop: 8,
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
  deleteBtn: {
    padding: 4,
  },
});
