/* ============================================================
   Bakeboard Hot 100 - Billboard-style Calendar Dropdown
   Reads: AVAILABLE_DATES, CURRENT_CHART_DATE, BASE_PATH (globals)

   Three-level drill-down navigation:
     Day view   -> click "AUG" header -> Month view (12 months)
     Month view -> click "2020" header -> Year view (decade grid)
     Year view  -> select a year      -> Month view for that year
     Month view -> select a month     -> Day view for that month

   Dates/months/years without data are visually disabled.
   ============================================================ */

(function () {
  var MONTHS_SHORT = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];

  var VIEW_DAY = "day";
  var VIEW_MONTH = "month";
  var VIEW_YEAR = "year";
  var currentView = VIEW_DAY;

  // Build lookup structures for fast availability checks
  var availableSet = {};      // "2000-08-12" -> true
  var availableMonths = {};   // "2000-08" -> true
  var availableYears = {};    // "2000" -> true

  for (var i = 0; i < AVAILABLE_DATES.length; i++) {
    var d = AVAILABLE_DATES[i];
    availableSet[d] = true;
    availableMonths[d.substring(0, 7)] = true;  // "YYYY-MM"
    availableYears[d.substring(0, 4)] = true;   // "YYYY"
  }

  function monthHasData(y, m) {
    return availableMonths[y + "-" + pad(m + 1)] === true;
  }

  function yearHasData(y) {
    return availableYears["" + y] === true;
  }

  // Parse the current chart date
  var parts = CURRENT_CHART_DATE.split("-");
  var selectedDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  var viewMonth = selectedDate.getMonth();
  var viewYear = selectedDate.getFullYear();

  // DOM refs
  var trigger = document.getElementById("trigger");
  var dropdown = document.getElementById("calDropdown");
  var backdrop = document.getElementById("backdrop");
  var calMonth = document.getElementById("calMonth");
  var calYear = document.getElementById("calYear");
  var calGrid = document.getElementById("calGrid");
  var calDow = document.querySelector(".cal-dow");
  var prevBtn = document.getElementById("prevMonth");
  var nextBtn = document.getElementById("nextMonth");

  if (!trigger || !calGrid) return;

  function pad(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  function formatDateStr(y, m, d) {
    return y + "-" + pad(m + 1) + "-" + pad(d);
  }

  function getChartWeek(date) {
    var dt = new Date(date);
    var day = dt.getDay();
    var sun = new Date(dt);
    sun.setDate(dt.getDate() - day);
    var sat = new Date(sun);
    sat.setDate(sun.getDate() + 6);
    return { start: sun, end: sat };
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() &&
           a.getMonth() === b.getMonth() &&
           a.getDate() === b.getDate();
  }

  function inRange(dt, start, end) {
    return dt.getTime() >= start.getTime() && dt.getTime() <= end.getTime();
  }

  var now = new Date();

  function canGoForwardDay() {
    return viewYear < now.getFullYear() || (viewYear === now.getFullYear() && viewMonth < now.getMonth());
  }

  function canGoForwardMonth() {
    return viewYear < now.getFullYear();
  }

  function decadeStart() {
    return Math.floor(viewYear / 10) * 10;
  }

  function canGoForwardYear() {
    return decadeStart() + 9 < now.getFullYear();
  }

  // ── Render dispatcher ──

  function render() {
    if (currentView === VIEW_DAY) {
      renderDayView();
    } else if (currentView === VIEW_MONTH) {
      renderMonthView();
    } else {
      renderYearView();
    }
  }

  // ── DAY VIEW ──

  function renderDayView() {
    calMonth.textContent = MONTHS_SHORT[viewMonth];
    calMonth.className = "cal-month cal-header__clickable";
    calYear.textContent = viewYear;
    calYear.className = "cal-year cal-header__clickable";

    calDow.style.display = "";
    calGrid.className = "cal-grid";

    prevBtn.disabled = false;
    nextBtn.disabled = !canGoForwardDay();

    var firstOfMonth = new Date(viewYear, viewMonth, 1);
    var startDay = firstOfMonth.getDay();
    var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    var prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    var week = getChartWeek(selectedDate);

    calGrid.innerHTML = "";

    for (var i = startDay - 1; i >= 0; i--) {
      var dn = prevMonthDays - i;
      calGrid.appendChild(makeDayCell(dn, new Date(viewYear, viewMonth - 1, dn), true, week));
    }
    for (var dd = 1; dd <= daysInMonth; dd++) {
      calGrid.appendChild(makeDayCell(dd, new Date(viewYear, viewMonth, dd), false, week));
    }
    var total = calGrid.children.length;
    var rem = total % 7 === 0 ? 0 : 7 - (total % 7);
    for (var n = 1; n <= rem; n++) {
      calGrid.appendChild(makeDayCell(n, new Date(viewYear, viewMonth + 1, n), true, week));
    }
  }

  function makeDayCell(dayNum, cellDate, isOutside, week) {
    var cell = document.createElement("span");
    cell.className = "cal-cell";
    cell.textContent = dayNum;

    if (isOutside) {
      cell.classList.add("outside");
      return cell;
    }

    // Chart data is weekly (Sun-Sat). Find the Saturday that ends this day's week.
    var dayOfWeek = cellDate.getDay(); // 0=Sun, 6=Sat
    var sat = new Date(cellDate);
    sat.setDate(cellDate.getDate() + (6 - dayOfWeek));
    var satStr = formatDateStr(sat.getFullYear(), sat.getMonth(), sat.getDate());
    var weekHasData = availableSet[satStr];

    // Week highlight (only for the current chart date's week)
    if (inRange(cellDate, week.start, week.end)) {
      cell.classList.add("in-week");
      if (sameDay(cellDate, week.start)) cell.classList.add("week-start");
      if (sameDay(cellDate, week.end)) cell.classList.add("week-end");
    }

    if (sameDay(cellDate, selectedDate)) {
      cell.classList.add("selected");
    }

    if (weekHasData) {
      // This day's week has chart data -- clickable, navigates to the Saturday
      cell.classList.add("clickable");
      cell.classList.add("has-data");
      cell.addEventListener("click", function () {
        window.location.href = BASE_PATH + "/" + satStr;
      });
    } else {
      // No data for this week -- visually disabled
      cell.classList.add("no-data");
    }

    return cell;
  }

  // ── MONTH VIEW ──

  function renderMonthView() {
    calMonth.textContent = "";
    calMonth.className = "cal-month";
    calYear.textContent = viewYear;
    calYear.className = "cal-year cal-header__clickable";

    calDow.style.display = "none";
    calGrid.className = "cal-grid cal-grid--4col";

    prevBtn.disabled = false;
    nextBtn.disabled = !canGoForwardMonth();

    calGrid.innerHTML = "";

    for (var m = 0; m < 12; m++) {
      var cell = document.createElement("span");
      cell.className = "cal-cell cal-cell--month";
      cell.textContent = MONTHS_SHORT[m];

      if (viewYear === selectedDate.getFullYear() && m === selectedDate.getMonth()) {
        cell.classList.add("cal-cell--active");
      }

      var isFuture = viewYear > now.getFullYear() || (viewYear === now.getFullYear() && m > now.getMonth());

      if (isFuture) {
        cell.classList.add("outside");
      } else if (monthHasData(viewYear, m)) {
        cell.classList.add("clickable");
        cell.classList.add("has-data");
      } else {
        cell.classList.add("no-data");
      }

      (function (month, el) {
        el.addEventListener("click", function () {
          if (el.classList.contains("outside") || el.classList.contains("no-data")) return;
          viewMonth = month;
          currentView = VIEW_DAY;
          render();
        });
      })(m, cell);

      calGrid.appendChild(cell);
    }
  }

  // ── YEAR VIEW ──

  function renderYearView() {
    var ds = decadeStart();

    calMonth.textContent = "";
    calMonth.className = "cal-month";
    calYear.textContent = ds + " - " + (ds + 9);
    calYear.className = "cal-year";

    calDow.style.display = "none";
    calGrid.className = "cal-grid cal-grid--4col";

    prevBtn.disabled = false;
    nextBtn.disabled = !canGoForwardYear();

    calGrid.innerHTML = "";

    for (var y = ds - 1; y <= ds + 10; y++) {
      var cell = document.createElement("span");
      cell.className = "cal-cell cal-cell--year";
      cell.textContent = y;

      var isOutsideDecade = y < ds || y > ds + 9;
      var isFuture = y > now.getFullYear();

      if (isOutsideDecade || isFuture) {
        cell.classList.add("outside");
      } else if (y === selectedDate.getFullYear()) {
        cell.classList.add("cal-cell--active");
        cell.classList.add("clickable");
        cell.classList.add("has-data");
      } else if (yearHasData(y)) {
        cell.classList.add("clickable");
        cell.classList.add("has-data");
      } else {
        cell.classList.add("no-data");
      }

      (function (year, el) {
        el.addEventListener("click", function () {
          if (year > now.getFullYear()) return;
          if (el.classList.contains("no-data") || el.classList.contains("outside")) return;
          viewYear = year;
          currentView = VIEW_MONTH;
          render();
        });
      })(y, cell);

      calGrid.appendChild(cell);
    }
  }

  // ── Header click handlers (drill up) ──

  calMonth.addEventListener("click", function (e) {
    e.stopPropagation();
    if (currentView === VIEW_DAY) {
      currentView = VIEW_MONTH;
      render();
    }
  });

  calYear.addEventListener("click", function (e) {
    e.stopPropagation();
    if (currentView === VIEW_DAY || currentView === VIEW_MONTH) {
      currentView = VIEW_YEAR;
      render();
    }
  });

  // ── Prev / Next ──

  prevBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (currentView === VIEW_DAY) {
      viewMonth--;
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    } else if (currentView === VIEW_MONTH) {
      viewYear--;
    } else {
      viewYear = decadeStart() - 10;
    }
    render();
  });

  nextBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (currentView === VIEW_DAY) {
      if (!canGoForwardDay()) return;
      viewMonth++;
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    } else if (currentView === VIEW_MONTH) {
      if (!canGoForwardMonth()) return;
      viewYear++;
    } else {
      if (!canGoForwardYear()) return;
      viewYear = decadeStart() + 10;
    }
    render();
  });

  // ── Open / close ──

  function openCal() {
    currentView = VIEW_DAY;
    viewMonth = selectedDate.getMonth();
    viewYear = selectedDate.getFullYear();
    render();
    dropdown.classList.add("visible");
    backdrop.classList.add("active");
    trigger.classList.add("open");
  }

  function closeCal() {
    dropdown.classList.remove("visible");
    backdrop.classList.remove("active");
    trigger.classList.remove("open");
  }

  trigger.addEventListener("click", function (e) {
    e.stopPropagation();
    if (dropdown.classList.contains("visible")) {
      closeCal();
    } else {
      openCal();
    }
  });

  backdrop.addEventListener("click", closeCal);
})();
