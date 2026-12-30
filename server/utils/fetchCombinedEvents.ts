export interface LocalEventImage {
  id: string;
  url: string;
  eventId: string;
  createdAt: string;
}

export interface LocalSignUp {
  id: string;
  userId: string;
  Notifications?: boolean;
  notifications?: boolean;
  totalGuests?: number;
  plusOneAdults?: number;
  plusOneKids?: number;
  User?: {
    firstname: string;
    lastname: string;
    profilePic?: string;
  };
}

export interface LocalEventData {
  id: string;
  googleCalendarEventId?: string | null;
  title: string;
  description: string;
  location?: string | null;
  startTime: string;
  endTime: string;
  eventLat?: number | null;
  eventLong?: number | null;
  capacity?: number | null;
  currentCapacity?: number;
  remainingCapacity?: number | null;
  tags?: string[];
  EventImages?: LocalEventImage[];
  SignUps?: LocalSignUp[];
  isArchived: boolean;
}

export interface LocalEventExtraById {
  Event: LocalEventData;
}

export interface CombinedEvent {
  id: string;
  googleCalendarEventId?: string | null;
  title: string;
  description: string;
  location: string;
  start: string;
  end: string;
  startTime: string;
  endTime: string;
  timeZone: string;
  eventLat?: number | null;
  eventLong?: number | null;
  capacity?: number | null;
  currentCapacity?: number;
  remainingCapacity?: number | null;
  tags?: string[];
  images?: LocalEventImage[];
  signUps?: LocalSignUp[];
  isArchived?: boolean;
}

function mapDbEventToCombined(
  dbEvent: LocalEventData,
  limitSignUps?: number,
): CombinedEvent {
  return {
    id: dbEvent.id,
    googleCalendarEventId: dbEvent.googleCalendarEventId ?? null,
    title: dbEvent.title,
    description: dbEvent.description ?? "",
    location: dbEvent.location ?? "",
    start: dbEvent.startTime,
    end: dbEvent.endTime,
    startTime: dbEvent.startTime,
    endTime: dbEvent.endTime,
    timeZone: "UTC",
    eventLat: dbEvent.eventLat ?? null,
    eventLong: dbEvent.eventLong ?? null,
    capacity: dbEvent.capacity,
    currentCapacity: dbEvent.currentCapacity,
    remainingCapacity: dbEvent.remainingCapacity,
    tags: dbEvent.tags,
    images: dbEvent.EventImages ?? [],
    signUps:
      limitSignUps !== undefined
        ? (dbEvent.SignUps ?? []).slice(0, limitSignUps)
        : (dbEvent.SignUps ?? []),
    isArchived: dbEvent.isArchived,
  };
}

// Fetch all events from the database (source of truth).
export async function fetchCombinedEvents(): Promise<CombinedEvent[]> {
  try {
    const events = await $fetch<LocalEventData[]>("/api/event");
    return (events ?? []).map((dbEvent) => mapDbEventToCombined(dbEvent, 3));
  } catch (error) {
    console.error("Error fetching events:", error);
    return [];
  }
}

// Fetch one event by ID from the database (source of truth).
export async function fetchCombinedEventById(
  id: string,
): Promise<CombinedEvent | null> {
  try {
    const response = await $fetch<LocalEventExtraById>(
      `/api/event/${encodeURIComponent(id)}`,
    );
    if (!response?.Event) return null;
    return mapDbEventToCombined(response.Event);
  } catch (error) {
    console.error(`Error fetching event for id ${id}:`, error);
    return null;
  }
}
