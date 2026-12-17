"use strict";

// Часы клиники по дням недели: ключ — день недели (0 — воскресенье),
// значение — [минуты открытия, минуты закрытия] или null в выходной.
var SCHEDULE = {
  0: [9 * 60, 15 * 60],
  1: null,
  2: [9 * 60, 19 * 60],
  3: [9 * 60, 19 * 60],
  4: [9 * 60, 19 * 60],
  5: [9 * 60, 19 * 60],
  6: [9 * 60, 15 * 60]
};

// Предложный падеж для фразы «откроется во вторник».
var DAY_PREPOSITIONAL = [
  "в воскресенье",
  "в понедельник",
  "во вторник",
  "в среду",
  "в четверг",
  "в пятницу",
  "в субботу"
];

// Текущий день и минуты суток по времени клиники (Балабаново, Москва, UTC+3).
// Если Intl с часовым поясом недоступен, остаётся время устройства.
function clinicNow(date) {
  var now = date || new Date();
  try {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Moscow",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).formatToParts(now);
    var got = {};
    parts.forEach(function (part) {
      got[part.type] = part.value;
    });
    var dayNames = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var day = dayNames[got.weekday];
    var hour = parseInt(got.hour, 10) % 24;
    var minute = parseInt(got.minute, 10);
    if (day !== undefined && !isNaN(hour) && !isNaN(minute)) {
      return { day: day, minutes: hour * 60 + minute };
    }
  } catch (error) {
    // остаёмся на времени устройства
  }
  return { day: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() };
}

function formatHour(minutes) {
  var h = Math.floor(minutes / 60);
  var m = minutes % 60;
  return h + ":" + (m < 10 ? "0" + m : m);
}

function computeStatus(now) {
  var today = SCHEDULE[now.day];

  if (today) {
    if (now.minutes >= today[0] && now.minutes < today[1]) {
      return { open: true, text: "Сейчас открыто, до " + formatHour(today[1]) };
    }
    if (now.minutes < today[0]) {
      return { open: false, text: "Сейчас закрыто, откроется сегодня в " + formatHour(today[0]) };
    }
  }

  for (var offset = 1; offset <= 7; offset += 1) {
    var day = (now.day + offset) % 7;
    var hours = SCHEDULE[day];
    if (hours) {
      var when = offset === 1 ? "завтра" : DAY_PREPOSITIONAL[day];
      var lead = today ? "Сейчас закрыто, " : "Сегодня выходной, ";
      return { open: false, text: lead + "откроется " + when + " в " + formatHour(hours[0]) };
    }
  }

  return { open: false, text: "Смотрите график работы в таблице" };
}

// --- DOM ---

function updateStatus() {
  var now = clinicNow();
  var status = computeStatus(now);
  var scheduleRows = document.querySelectorAll(".schedule tr[data-day]");

  document.querySelectorAll(".open-status").forEach(function (el) {
    el.textContent = status.text;
    el.dataset.open = status.open ? "true" : "false";
  });

  scheduleRows.forEach(function (row) {
    var isToday = Number(row.dataset.day) === now.day;
    row.classList.toggle("is-today", isToday);
    row.setAttribute("aria-current", isToday ? "date" : "false");

    var existing = row.querySelector(".today-mark");
    if (existing) {
      existing.remove();
    }
    if (isToday) {
      var head = row.querySelector("th");
      if (head) {
        var mark = document.createElement("span");
        mark.className = "today-mark";
        mark.setAttribute("aria-hidden", "true");
        mark.textContent = "сегодня";
        head.appendChild(mark);
      }
    }
  });
}

if (typeof document !== "undefined") {
  updateStatus();
  window.setInterval(updateStatus, 60000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      updateStatus();
    }
  });
}
