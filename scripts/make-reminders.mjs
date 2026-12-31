// Writes one daily calendar reminder per half hour, 05:00 to 09:00, into remind/.
import { mkdirSync, writeFileSync } from 'node:fs';

const dir = new URL('../remind/', import.meta.url);
const summary = 'Kora: measure\\, then walk'; // commas are escaped in calendar text
mkdirSync(dir, { recursive: true });

for (let minutes = 5 * 60; minutes <= 9 * 60; minutes += 30) {
  const time = [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join('');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kora//Reminder//EN',
    'BEGIN:VEVENT',
    `UID:kora-reminder-${time}@kora`,
    'DTSTAMP:20261231T000000Z',
    `DTSTART:20270101T${time}00`, // no time zone: rings at this time wherever the phone is
    'DURATION:PT10M',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${summary}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${summary}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  writeFileSync(new URL(`${time}.ics`, dir), lines.join('\r\n') + '\r\n');
}
