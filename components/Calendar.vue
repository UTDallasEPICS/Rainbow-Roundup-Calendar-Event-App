<template>
  <div class="calendar-container">
    <p class="mb-3 text-sm text-gray-600 text-left">
      Calendar times are shown in <strong>UTC</strong>. Select an event to view both UTC and Texas local time (CT).
    </p>
    <ClientOnly>
      <FullCalendar ref="calendarRef" :options="calendarOptions" class="calendar z-10" />
    </ClientOnly>

    <section class="mobile-day-schedule" aria-live="polite">
      <h2 class="mobile-day-schedule-title">{{ selectedDateLabel }}</h2>
      <button v-if="userData?.role === 'ADMIN' || userData?.role === 'SUPER'" @click="showModal = true" class="mobile-day-schedule-add-event-button">
        Add Event
      </button>
      <ul v-if="selectedDateEvents.length" class="mobile-day-schedule-list">
        <li v-for="event in selectedDateEvents" :key="event.id" class="mobile-day-schedule-item">
          <button type="button" class="mobile-day-schedule-button" @click="openScheduledEvent(event)">
            <time class="mobile-day-schedule-time">{{ formatEventTime(event) }}</time>
            <span class="mobile-day-schedule-details">
              <span class="mobile-day-schedule-event-title">{{ event.title }}</span>
              <span v-if="event.location" class="mobile-day-schedule-location">{{ event.location }}</span>
            </span>
          </button>
        </li>
      </ul>
      <p v-else class="mobile-day-schedule-empty">No events scheduled for this day.</p>
    </section>

    <Teleport to="body">
      <div>
        <ViewEvent @close-view-event-window="showEventWindow = false" @event-deleted="(id) => deleteEvent(id)" @event-edited="(e) => editEvent(e)" v-if="showEventWindow" :eventId="selectedEvent.id" />
      </div>

      <!-- Add Event Modal -->
      <div
        v-if="showModal"
        class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center"
      >
        <div
          class="bg-white rounded-2xl w-full max-w-2xl p-6 shadow-xl overflow-y-auto max-h-[90vh]"
        >
          <h3 class="text-xl font-bold mb-4 text-gray-800">Add Event</h3>
          <form @submit.prevent="submitEvent" class="space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                v-model="eventForm.title"
                placeholder="Title"
                required
                class="input"
              />
              <input
                type="number"
                min="1"
                v-model.number="eventForm.capacity"
                placeholder="Capacity"
                required
                class="input"
              />
            </div>

            <textarea
              v-model="eventForm.description"
              placeholder="Description"
              rows="3"
              class="input w-full"
            ></textarea>

            <input
              v-model="eventForm.location"
              placeholder="Location"
              class="input w-full"
            />

            <Map :address="eventForm.location" />

            <section aria-label="Event photos">
              <h2 class="text-sm font-medium text-gray-800 mb-2">Event Photos</h2>
              <div
                class="relative aspect-video w-full overflow-hidden rounded-xl bg-gray-100"
              >
                <img
                  v-if="eventImages.length"
                  :src="eventImages[activeImageIndex].url"
                  :alt="`Event photo ${activeImageIndex + 1}`"
                  class="h-full w-full object-cover"
                />
                <div
                  v-else
                  class="flex h-full items-center justify-center text-sm text-gray-500"
                >
                  Event photos will appear here
                </div>

                <template v-if="eventImages.length > 1">
                  <button
                    type="button"
                    aria-label="Previous event photo"
                    class="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-gray-800 shadow hover:bg-white"
                    @click="showPreviousImage"
                  >
                    <span aria-hidden="true">&lt;</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Next event photo"
                    class="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-gray-800 shadow hover:bg-white"
                    @click="showNextImage"
                  >
                    <span aria-hidden="true">&gt;</span>
                  </button>
                  <div
                    class="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-2 py-1 text-xs text-white"
                    aria-live="polite"
                  >
                    {{ activeImageIndex + 1 }} / {{ eventImages.length }}
                  </div>
                </template>
              </div>
              <div class="mt-3 flex gap-2">
                <input
                  ref="imageFileInput"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  class="hidden"
                  @change="handleImageUpload"
                />
                <button
                  type="button"
                  :disabled="isSubmittingEvent || !!createdEventId"
                  class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  @click="openImageFilePicker"
                >
                  Add images
                </button>
                <button
                  type="button"
                  :disabled="!eventImages.length || isSubmittingEvent || !!createdEventId"
                  class="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  @click="deleteCurrentImage"
                >
                  Remove current image
                </button>
              </div>
              <p class="mt-2 text-xs text-gray-500">
                Image changes are saved when you create the event.
              </p>
              <p
                v-if="imageUploadError"
                role="alert"
                class="mt-2 text-sm text-red-600"
              >
                {{ imageUploadError }}
              </p>
            </section>

            <!-- DELETE if we don't end up using google maps API  -->
            <!-- <Map @update:location="updateLocation" /> -->

            <div class="space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label class="text-sm font-medium text-gray-700" for="create-event-timezone">
                  Input Timezone
                </label>
                <select
                  id="create-event-timezone"
                  :value="eventForm.inputTimeZone"
                  class="input py-1 text-sm"
                  @change="switchCreateInputTimeZone($event.target.value)"
                >
                  <option
                    v-for="option in EVENT_TIME_ZONE_OPTIONS"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </option>
                </select>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label class="text-sm text-gray-600">
                  Start ({{ inputTimeZoneLabel }}):
                  <input
                    type="datetime-local"
                    :value="eventForm.start"
                    @input="eventForm.start = $event.target.value"
                    class="input w-full"
                    required
                  />
                </label>
                <label class="text-sm text-gray-600">
                  End ({{ inputTimeZoneLabel }}):
                  <input
                    type="datetime-local"
                    :value="eventForm.end"
                    @input="eventForm.end = $event.target.value"
                    class="input w-full"
                    required
                  />
                </label>
              </div>
              <div
                v-if="createTimePreview.utc || createTimePreview.texas"
                class="rounded-lg bg-gray-50 border border-gray-200 px-3 py-2 text-xs text-gray-700 space-y-1 text-left"
              >
                <div><strong>Stored (UTC):</strong> {{ createTimePreview.utc }}</div>
                <div><strong>Texas (CT):</strong> {{ createTimePreview.texas }}</div>
              </div>
            </div>

            <div class="flex justify-end gap-3 mt-4">
              <button
                type="submit"
                :disabled="isSubmittingEvent"
                class="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
              >
                {{ isSubmittingEvent ? "Saving…" : createdEventId ? "Retry image upload" : "Add" }}
              </button>
              <button
                @click="closeCreateEventModal"
                type="button"
                :disabled="isSubmittingEvent"
                class="bg-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-400 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang='js'> // TODO: Should be lang='ts' but that for later
import { ref, computed, nextTick } from "vue";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

const router = useRouter();
import { authClient } from "~/composables/auth";
import {
  EVENT_TIME_ZONE_OPTIONS,
  formatEventRangeDual,
  formatEventTimeDual,
  parseDateTimeLocalToUtcISO,
  toDateTimeLocalInput,
} from "~/utils/eventTime";
const { data: session, status } = await authClient.getSession();
const userData = session.user;
console.log(session.value);
//const isAuthenticated = computed(() => status.value === "authenticated");
const showModal = ref(false);
const eventForm = ref({
  title: "",
  description: "",
  start: "",
  end: "",
  inputTimeZone: "UTC",
  capacity: null,
  location: "",
  address: "",
  lat: null,
  lng: null,
});

const inputTimeZoneLabel = computed(
  () =>
    EVENT_TIME_ZONE_OPTIONS.find(
      (option) => option.value === eventForm.value.inputTimeZone,
    )?.label ?? "UTC",
);

const createTimePreview = computed(() => {
  const startUtc = parseDateTimeLocalToUtcISO(
    eventForm.value.start,
    eventForm.value.inputTimeZone,
  );
  const endUtc = parseDateTimeLocalToUtcISO(
    eventForm.value.end,
    eventForm.value.inputTimeZone,
  );
  if (!startUtc) return { utc: "", texas: "" };
  return formatEventRangeDual(startUtc, endUtc);
});

function switchCreateInputTimeZone(nextTimeZone) {
  const prevTimeZone = eventForm.value.inputTimeZone;
  if (nextTimeZone === prevTimeZone) return;

  const startUtc = parseDateTimeLocalToUtcISO(eventForm.value.start, prevTimeZone);
  const endUtc = parseDateTimeLocalToUtcISO(eventForm.value.end, prevTimeZone);
  eventForm.value.inputTimeZone = nextTimeZone;
  if (startUtc) {
    eventForm.value.start = toDateTimeLocalInput(startUtc, nextTimeZone);
  }
  if (endUtc) {
    eventForm.value.end = toDateTimeLocalInput(endUtc, nextTimeZone);
  }
}

function toCalendarEvent(dbEvent) {
  return {
    id: dbEvent.id,
    title: dbEvent.title,
    start: dbEvent.startTime ?? dbEvent.start,
    end: dbEvent.endTime ?? dbEvent.end,
    description: dbEvent.description ?? "",
    location: dbEvent.location ?? "",
    capacity: dbEvent.capacity,
    eventLat: dbEvent.eventLat ?? null,
    eventLong: dbEvent.eventLong ?? null,
    timeZone: "UTC",
  };
}
const pendingImageUploads = ref([]);
const eventImages = computed(() =>
  pendingImageUploads.value.map((pendingImage) => ({
    id: pendingImage.id,
    url: pendingImage.previewUrl,
  })),
);
const activeImageIndex = ref(0);
const imageFileInput = ref(null);
const isSubmittingEvent = ref(false);
const imageUploadError = ref("");
const createdEventId = ref("");

const selectedEvent = ref(null);
const rsvpResponse = ref(null);

const showEventWindow = ref(false);
const calendarRef = ref(null);
const selectedDate = ref(new Date());

const selectedDateLabel = computed(() =>
  selectedDate.value.toLocaleDateString(undefined, {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }) + " (UTC)"
);

const selectedDateEvents = computed(() => {
  const dayStartMs = Date.UTC(
    selectedDate.value.getUTCFullYear(),
    selectedDate.value.getUTCMonth(),
    selectedDate.value.getUTCDate(),
  );
  const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000;

  return (calendarOptions.value.events || [])
    .filter((event) => {
      if (!event.start) return false;

      const eventStartMs = toCalendarDate(event.start).getTime();
      const eventEndMs = event.end ? toCalendarDate(event.end).getTime() : null;
      return (
        eventStartMs < dayEndMs &&
        (eventEndMs !== null ? eventEndMs > dayStartMs : eventStartMs >= dayStartMs)
      );
    })
    .sort((first, second) => new Date(first.start) - new Date(second.start));
});

function toCalendarDate(value) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }
  return value instanceof Date ? value : new Date(value);
}

function formatEventTime(event) {
  if (event.allDay || (typeof event.start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(event.start))) {
    return "All day (UTC)";
  }

  return formatEventTimeDual(event.start);
}

function enforceMobileMonthView() {
  const calendarApi = calendarRef.value?.getApi();
  if (!calendarApi) return;

  renderMobileEventDots(calendarApi.getEvents());

  if (
    window.matchMedia("(max-width: 768px)").matches &&
    calendarApi.view.type !== "dayGridMonth"
  ) {
    calendarApi.changeView("dayGridMonth");
  }
}

function renderMobileEventDots(events) {
  const calendarElement = calendarRef.value?.getApi().el;
  if (!calendarElement) return;

  calendarElement.querySelectorAll(".mobile-calendar-event-dot").forEach((dot) => dot.remove());
  if (!window.matchMedia("(max-width: 768px)").matches) return;

  calendarElement.querySelectorAll(".fc-daygrid-day[data-date]").forEach((dayCell) => {
    const [year, month, day] = dayCell.dataset.date.split("-").map(Number);
    const dayStartMs = Date.UTC(year, month - 1, day);
    const dayEndMs = Date.UTC(year, month - 1, day + 1);
    const hasEvent = events.some((event) => {
      if (!event.start) return false;
      const startMs = event.start.getTime();
      if (!event.end) return startMs >= dayStartMs && startMs < dayEndMs;
      return startMs < dayEndMs && event.end.getTime() > dayStartMs;
    });

    if (hasEvent) {
      const dot = document.createElement("span");
      dot.className = "mobile-calendar-event-dot";
      dot.setAttribute("aria-hidden", "true");
      dayCell.append(dot);
    }
  });
}

function openScheduledEvent(event) {
  selectedEvent.value = {
    id: event.id,
    title: event.title,
    description: event.description,
    start: event.start,
    end: event.end,
    timeZone: event.timeZone,
    location: event.location,
  };
  showEventWindow.value = true;
}



const calendarOptions = ref({
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
  initialView: "dayGridMonth",
  timeZone: "UTC",
  events: [],
  headerToolbar: {
    left: "prev,next today",
    center: "title",
    right: "dayGridMonth,timeGridWeek,timeGridDay",
  },
  dateClick: (info) => {
    if (window.matchMedia("(max-width: 768px)").matches) {
      selectedDate.value = info.date;
    }
  },
  datesSet: (info) => {
    nextTick(() => renderMobileEventDots(info.view.calendar.getEvents()));
  },
  eventsSet: (events) => {
    nextTick(() => renderMobileEventDots(events));
  },
  editable: false,
  selectable:
    userData?.role === "ADMIN" || userData?.role === "SUPER" || false,
  select: (info) => {
    showModal.value = true;
    const tz = eventForm.value.inputTimeZone;
    const startUtc = /^\d{4}-\d{2}-\d{2}$/.test(info.startStr)
      ? `${info.startStr}T12:00:00Z`
      : info.startStr;
    const endUtc = /^\d{4}-\d{2}-\d{2}$/.test(info.endStr)
      ? `${info.endStr}T13:00:00Z`
      : info.endStr;
    eventForm.value.start = toDateTimeLocalInput(startUtc, tz);
    eventForm.value.end = toDateTimeLocalInput(endUtc, tz);
  },

  eventClick: (info) => {
    selectedEvent.value = {
      id: info.event.id,
      title: info.event.title,
      description: info.event.extendedProps.description,
      start: info.event.start,
      end: info.event.end,
      timeZone: "UTC",
      location: info.event.extendedProps.location,
    };

    showEventWindow.value = true;
  },
});

onMounted(async () => {
  try {
    const events = await $fetch("/api/event");
    if (Array.isArray(events)) {
      calendarOptions.value.events = events.map(toCalendarEvent);
    }
  } catch (error) {
    console.error("Error fetching events:", error);
  }
});

const handleEscapeKey = (e) => {
  if (e.key === "Escape") {
    closeCreateEventModal();
    showEventWindow.value = false;
  }
};

onMounted(() => {
  window.addEventListener("keydown", handleEscapeKey);
  window.addEventListener("resize", enforceMobileMonthView);
  nextTick(enforceMobileMonthView);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleEscapeKey);
  window.removeEventListener("resize", enforceMobileMonthView);
});

const submitEvent = async () => {
  if (isSubmittingEvent.value) return;

  isSubmittingEvent.value = true;
  imageUploadError.value = "";

  try {
    if (!createdEventId.value) {
      // Validation for location
      // if (!eventForm.value.location || eventForm.value.lat === null || eventForm.value.lng === null) {
      //   alert("Please select a valid location on the map before submitting.");
      //   return;
      // }
      if (!eventForm.value.location) {
        alert("Please enter a location.");
        return;
      }

      const startUtcISO = parseDateTimeLocalToUtcISO(
        eventForm.value.start,
        eventForm.value.inputTimeZone,
      );
      const endUtcISO = parseDateTimeLocalToUtcISO(
        eventForm.value.end,
        eventForm.value.inputTimeZone,
      );

      if (!startUtcISO || !endUtcISO) {
        alert("Please enter valid start and end times.");
        return;
      }

      const startTime = new Date(startUtcISO);
      const endTime = new Date(endUtcISO);
      const currentTime = new Date();

      if (startTime < currentTime) {
        alert("Event start time cannot be in the past. Please select a future date and time.");
        return;
      }

      if (endTime <= startTime) {
        alert("Event end time must be after the start time.");
        return;
      }

      const response = await $fetch("/api/event", {
        method: "POST",
        body: {
          title: eventForm.value.title,
          description: eventForm.value.description ?? "",
          eventLat: eventForm.value.lat,
          eventLong: eventForm.value.lng,
          location: eventForm.value.location,
          startTime: startUtcISO,
          endTime: endUtcISO,
          capacity: eventForm.value.capacity ? Number(eventForm.value.capacity) : null,
        },
      });

      const createdEvent = response?.data;
      if (!createdEvent?.id) {
        throw new Error("Server did not return the created event.");
      }

      createdEventId.value = createdEvent.id;

      if (response.googleSync && !response.googleSync.synced && !response.googleSync.skipped) {
        console.warn("Event saved to DB, but Google Calendar sync failed:", response.googleSync.error);
      }

      calendarOptions.value.events = [
        ...(calendarOptions.value.events || []),
        toCalendarEvent(createdEvent),
      ];
    }

    for (const pendingImage of [...pendingImageUploads.value]) {
      const formData = new FormData();
      formData.append("file", pendingImage.file);
      await $fetch(`/api/event/${encodeURIComponent(createdEventId.value)}/images`, {
        method: "POST",
        body: formData,
      });
      URL.revokeObjectURL(pendingImage.previewUrl);
      pendingImageUploads.value = pendingImageUploads.value.filter(
        (image) => image.id !== pendingImage.id,
      );
    }

    closeCreateEventModal(true);
  } catch (error) {
    console.error("Failed to submit event:", error);
    imageUploadError.value = createdEventId.value
      ? `Event created, but image upload failed: ${error.data?.statusMessage || error.data?.message || error.message || "Please retry."}`
      : error.data?.statusMessage || error.data?.message || error.message || "Could not create the event. Please try again.";
  } finally {
    isSubmittingEvent.value = false;
  }
};

function openImageFilePicker() {
  imageUploadError.value = "";
  imageFileInput.value?.click();
}

function handleImageUpload(uploadEvent) {
  const input = uploadEvent.target;
  const file = input.files?.[0];
  if (!file) return;

  imageUploadError.value = "";
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!allowedTypes.includes(file.type)) {
    imageUploadError.value =
      "Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.";
    input.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    imageUploadError.value = "File too large. Maximum size is 5 MB.";
    input.value = "";
    return;
  }

  pendingImageUploads.value.push({
    id: `pending-${Date.now()}-${Math.random()}`,
    file,
    previewUrl: URL.createObjectURL(file),
  });
  activeImageIndex.value = eventImages.value.length - 1;
  input.value = "";
}

function deleteCurrentImage() {
  const image = eventImages.value[activeImageIndex.value];
  if (!image || isSubmittingEvent.value) return;

  const pendingImage = pendingImageUploads.value.find(
    (pending) => pending.id === image.id,
  );
  if (pendingImage) URL.revokeObjectURL(pendingImage.previewUrl);
  pendingImageUploads.value = pendingImageUploads.value.filter(
    (pending) => pending.id !== image.id,
  );
  activeImageIndex.value = Math.max(
    0,
    Math.min(activeImageIndex.value, eventImages.value.length - 1),
  );
}

function showPreviousImage() {
  if (!eventImages.value.length) return;
  activeImageIndex.value =
    (activeImageIndex.value - 1 + eventImages.value.length) %
    eventImages.value.length;
}

function showNextImage() {
  if (!eventImages.value.length) return;
  activeImageIndex.value =
    (activeImageIndex.value + 1) % eventImages.value.length;
}

function closeCreateEventModal(force = false) {
  if (isSubmittingEvent.value && !force) return;

  showModal.value = false;
  for (const pendingImage of pendingImageUploads.value) {
    URL.revokeObjectURL(pendingImage.previewUrl);
  }
  pendingImageUploads.value = [];
  activeImageIndex.value = 0;
  imageUploadError.value = "";
  createdEventId.value = "";
  eventForm.value = {
    title: "",
    description: "",
    start: "",
    end: "",
    inputTimeZone: "UTC",
    capacity: null,
    location: "",
    address: "",
    lat: null,
    lng: null,
  };
}

const respondToEvent = async (response) => {
  rsvpResponse.value = response;

  const userId = userData.id; // Replace with actual user ID from auth
  const eventId = selectedEvent.value.id;

  if (response === "yes") {
    try {
      const result = await $fetch("/api/signup", {
        method: "POST",
        body: {
          userId,
          eventId,
          notifications: true, // or false based on your UI
        },
      });
      console.log("RSVP success:", result);
    } catch (err) {
      console.error("RSVP failed:", err);
    }
  } else if (response === "no") {
    try {
      // Step 1: Get the signup ID
      const signup = await $fetch(`/api/signup/lookup`, {
        method: "POST",
        body: {
          userId,
          eventId,
        },
      });

      if (!signup || !signup.id) {
        console.warn("No RSVP found to remove.");
        return;
      }

      // Step 2: Delete the RSVP using the ID
      const result = await $fetch(`/api/signup/${signup.id}`, {
        method: "DELETE",
      });

      console.log("RSVP removed successfully:", result);
    } catch (err) {
      console.error("Failed to remove RSVP:", err);
    }
  }
};

function updateLocation(location) {
  eventForm.value.lat = location.lat;
  eventForm.value.lng = location.lng;

  // If we have a name/address from Autocomplete, use them.
  if (location.name || location.address) {
    eventForm.value.location = location.name || location.address || "";
    eventForm.value.address = location.address || "";
  } else {
    // If no name/address, default to coordinates
    const coordsString = `Lat: ${location.lat.toFixed(
      6
    )}, Lng: ${location.lng.toFixed(6)}`;
    eventForm.value.location = coordsString;
    eventForm.value.address = coordsString;
  }
}

// given an id of an event, deletes event from the list
function deleteEvent(deleteId) {

  // search through events in event list. if event id matches, then delete it from the list
  for (let i = 0; i < calendarOptions.value.events.length; i++)
  {
    if (calendarOptions.value.events[i].id == deleteId)
    {
      calendarOptions.value.events.splice(i, 1);
      break;
    }
  }
}

// given an edited version of an event (DB shape), edit the event in the list
function editEvent(newEvent) {
  const mappedEvent = toCalendarEvent(newEvent);
  calendarOptions.value.events = (calendarOptions.value.events || []).map(
    (item) => (item.id == mappedEvent.id ? mappedEvent : item),
  );
}
</script>

<style scoped>
.calendar-container {
  width: 100%;
  height: 100%;
  padding: 1rem;
}

.calendar {
  height: 800px;
}

.mobile-day-schedule {
  display: none;
}

@media (max-width: 768px) {
  .mobile-day-schedule-add-event-button {
    font-size: 0.6rem;
    /* justify-self: center; */
    display: block;
    margin: 1rem 0;
    padding: 0.5rem 1rem;
    background-color: #3b82f6;
    color: white;
    border: none;
    border-radius: 0.375rem;
    cursor: pointer;
  }
  .mobile-day-schedule {
    display: block;
    margin-top: 1rem;
    padding: 1rem;
    border: 1px solid #d1d5db;
    border-radius: 0.75rem;
    background: #fff;
    text-align: left;
  }

  .mobile-day-schedule-title {
    margin: 0 0 0.75rem;
    font-size: 1rem;
    font-weight: 700;
    color: #1f2937;
  }

  .mobile-day-schedule-list {
    display: grid;
    gap: 0.625rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .mobile-day-schedule-item {
    padding: 0;
    border-top: 1px solid #e5e7eb;
  }

  .mobile-day-schedule-button {
    display: grid;
    width: 100%;
    grid-template-columns: 4.5rem minmax(0, 1fr);
    gap: 0.75rem;
    padding: 0.625rem 0;
    border: 0;
    background: transparent;
    text-align: left;
    cursor: pointer;
  }

  .mobile-day-schedule-button:focus-visible {
    outline: 2px solid #3a8dde;
    outline-offset: 2px;
  }

  .mobile-day-schedule-time {
    padding-top: 0.125rem;
    font-size: 0.8125rem;
    font-weight: 600;
    color: #4b5563;
  }

  .mobile-day-schedule-details {
    display: grid;
    gap: 0.25rem;
    min-width: 0;
  }

  .mobile-day-schedule-event-title {
    overflow-wrap: anywhere;
    font-size: 0.9375rem;
    font-weight: 600;
    color: #111827;
  }

  .mobile-day-schedule-location,
  .mobile-day-schedule-empty {
    font-size: 0.8125rem;
    color: #6b7280;
    overflow-wrap: anywhere;
  }
}

.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  width: 400px;
  max-width: 95%;
  max-height: 90vh;
  overflow-y: scroll;
}

.modal-actions {
  margin-top: 1rem;
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

.custom-event-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.event-btn {
  font-size: 0.9rem;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  transition: background-color 0.3s ease, color 0.3s ease;
  background-color: #e8eaed;
  color: #3c4043;
}

.event-btn.yes {
  background-color: #e8f0fe;
}

.event-btn.no {
  background-color: #fce8e6;
}

.event-btn.selected.yes {
  background-color: #1a73e8;
  color: white;
}

.event-btn.selected.no {
  background-color: #d93025;
  color: white;
}

.modal-title {
  font-size: 1.25rem;
  font-weight: bold;
  margin-bottom: 0.75rem;
}

.rsvp-section {
  margin-top: 1.25rem;
  margin-bottom: 1rem;
}

.rsvp-label {
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.rsvp-buttons {
  display: flex;
  gap: 1rem;
}

.event-btn {
  font-size: 0.9rem;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.event-btn.no {
  background-color: #e8eaed;
  color: #3c4043;
}

.event-btn.yes:hover {
  background-color: #185abc;
}

.event-btn.no:hover {
  background-color: #d93025;
}
.form-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-content input,
.form-content textarea,
.form-content select {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ccc;
  border-radius: 6px;
  font-size: 0.95rem;
}

.form-content h4 {
  font-size: 1rem;
  margin-bottom: 0.25rem;
  border-bottom: 1px solid #eee;
  padding-bottom: 0.25rem;
  color: #333;
}

.modal label {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.horizontal-modal {
  width: 90%;
  max-width: 900px;
}

.form-horizontal {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-row {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: center;
}

textarea {
  flex: 1;
  min-width: 100%;
  resize: vertical;
}

input,
select,
label {
  flex: 1;
  min-width: 200px;
}

.modal-actions {
  justify-content: flex-end;
}
</style>
