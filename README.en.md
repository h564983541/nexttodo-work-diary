# Work diary

One minute a day: write what you did today. Date, weekday and weather are filled in for you; typing auto-saves and syncs across devices. Days with an entry get a mark on the NextTodo calendar. Paired with the Work reports plugin, entries become material for weekly and monthly reports.

## How to use

Open "Work diary" in the sidebar (under "More" on phones) and write what you did today; it saves about a second after you stop. The three cards on top show your streak, entries this month and total. Use ‹ › to change days, tap the date to pick any day, or "Today" to come back; tap a history row to view or fill in a past day.

"Insert today's completed tasks" fills the day's completed tasks into the entry.

AI agents can read and write entries via write_diary, read_diary and list_diary.

## Permissions

Reads tasks, folders and shares, only to find the day's completed tasks. Approximate location and api.open-meteo.com, nominatim.openstreetmap.org, uapis.cn, only to fetch today's weather and city for the entry header (about 1 km precision; uapis.cn by city name is the fallback). Location is never stored or sent elsewhere. Entries live in the plugin's own synced data, with a public read-only copy for plugins like Work reports.
