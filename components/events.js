const CACHE_KEY_DATA = "saga_events_data";
const CACHE_KEY_TIME = "saga_events_timestamp";
const CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour

async function loadCampusGroupsEvents() {
    const ICAL_URL = "/api/events.ics";
    const container = document.getElementById("events-feed");
    if (!container) return;

    // data-limit attribute so the main page / events.html display different numbers of events
    let limit = 1;
    if (container.dataset.limit) {
        limit = parseInt(container.dataset.limit, 10);
    } else if (window.location.pathname.includes("events")) {
        limit = 5;
    }

    try {
        let events = getCachedEvents();

        if (!events) {
            const response = await fetch(ICAL_URL);
            if (!response.ok) throw new Error(`HTTP ${response.status} fetching events`);

            const icsData = await response.text();
            if (!icsData.includes("BEGIN:VCALENDAR")) {
                throw new Error("Endpoint did not return valid iCal data");
            }

            events = parseICS(icsData);
            if (events.length > 0) {
                setCachedEvents(events);
            }
        }

        const now = new Date();

        const upcoming = events
            .filter(event => event.start >= now)
            .sort((a, b) => a.start - b.start)
            .slice(0, limit);

        if (upcoming.length === 0) {
            container.innerHTML = `<p class="events-loading">No upcoming events scheduled right now. Check back soon!</p>`;
            return;
        }

        container.innerHTML = upcoming.map(event => `
          <div class="event-card">
            <h3 class="event-title">${escapeHtml(event.summary)}</h3>
            <div class="event-meta">
              <span class="event-date">📅 ${formatDate(event.start)}</span>
              ${event.location ? `<span class="event-location">📍 ${escapeHtml(event.location)}</span>` : ''}
            </div>
            ${event.description ? `<p class="event-desc">${escapeHtml(event.description)}</p>` : ''}
          </div>
        `).join('');

    } catch (err) {
        console.error("Error loading CampusGroups events:", err);
        clearCachedEvents();

        container.innerHTML = `
          <p class="events-loading">
            Unable to load events automatically. View our upcoming schedule on 
            <a href="https://campusgroups.rit.edu/feeds?type=club&type_id=16190&tab=events" target="_blank" rel="noopener">CampusGroups</a>.
          </p>`;
    }
}

function getCachedEvents() {
    try {
        const cachedTime = localStorage.getItem(CACHE_KEY_TIME);
        const cachedData = localStorage.getItem(CACHE_KEY_DATA);

        if (!cachedTime || !cachedData) return null;

        const isExpired = Date.now() - parseInt(cachedTime, 10) > CACHE_DURATION_MS;
        if (isExpired) return null;

        const parsed = JSON.parse(cachedData);
        if (!Array.isArray(parsed) || parsed.length === 0) return null;

        return parsed.map(e => ({
            ...e,
            start: new Date(e.start)
        }));
    } catch (e) {
        console.warn("Failed to read events cache:", e);
        return null;
    }
}

function setCachedEvents(events) {
    try {
        localStorage.setItem(CACHE_KEY_DATA, JSON.stringify(events));
        localStorage.setItem(CACHE_KEY_TIME, Date.now().toString());
    } catch (e) {
        console.warn("Failed to write events cache:", e);
    }
}

function clearCachedEvents() {
    localStorage.removeItem(CACHE_KEY_DATA);
    localStorage.removeItem(CACHE_KEY_TIME);
}

function parseICS(icsData) {
    const events = [];
    const blocks = icsData.split("BEGIN:VEVENT");

    for (let i = 1; i < blocks.length; i++) {
        const block = blocks[i].split("END:VEVENT")[0];
        const event = {};

        const summaryMatch = block.match(/^SUMMARY(?:;[^:]*)?:(.*)$/m);
        const locationMatch = block.match(/^LOCATION(?:;[^:]*)?:(.*)$/m);
        const descMatch = block.match(/^DESCRIPTION(?:;[^:]*)?:(.*)$/m);
        const dtStartMatch = block.match(/^DTSTART(?:;[^:]*)?:(.*)$/m);

        if (summaryMatch) event.summary = cleanIcsText(summaryMatch[1]);
        if (locationMatch) event.location = cleanIcsText(locationMatch[1]);
        if (descMatch) event.description = cleanIcsText(descMatch[1]);

        if (dtStartMatch) {
            event.start = parseIcsDate(dtStartMatch[1].trim());
        }

        if (event.summary && event.start) {
            events.push(event);
        }
    }
    return events;
}

function parseIcsDate(icsDateStr) {
    const y = icsDateStr.substring(0, 4);
    const m = parseInt(icsDateStr.substring(4, 6), 10) - 1;
    const d = icsDateStr.substring(6, 8);

    if (icsDateStr.includes("T")) {
        const hh = icsDateStr.substring(9, 11);
        const mm = icsDateStr.substring(11, 13);
        const ss = icsDateStr.substring(13, 15);
        if (icsDateStr.endsWith("Z")) {
            return new Date(Date.UTC(y, m, d, hh, mm, ss));
        }
        return new Date(y, m, d, hh, mm, ss);
    }
    return new Date(y, m, d);
}

function cleanIcsText(text) {
    return text
        .trim()
        .replace(/\\,/g, ',')
        .replace(/\\;/g, ';')
        .replace(/\\n/g, '\n')
        .replace(/=0A/g, '\n')
        .replace(/=20/g, ' ');
}

function formatDate(date) {
    return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
    });
}

function escapeHtml(str) {
    return str.replace(/[&<>'"]/g,
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

document.addEventListener("DOMContentLoaded", loadCampusGroupsEvents);