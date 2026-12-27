// Spaced-review rules (see REVIEW_PLAN.md). Pure functions: no storage, no DOM, and "today" is always passed in.
// The page loads this as window.ReviewRules; tests/review-rules-check.js loads it with require().
(function (root) {
  var MAX_STARS = 5;
  var STAGES = ["Saved", "Learned", "Remembered", "Used again", "Solid", "Yours"]; // index = stars
  var WAIT_DAYS = [1, 1, 3, 7, 14]; // days until the next review, by stars. 5 stars is done.

  // Unlocked by total stars. The total uses each phrase's best, so a title never locks again.
  var TITLES = [
    { stars: 10, name: "First Words" }, { stars: 30, name: "Meeting Regular" },
    { stars: 80, name: "Go-to Speaker" }, { stars: 200, name: "Room Leader" },
  ];
  // The title held at this total (or null) and the next one to reach (or null).
  function titles(total) {
    var held = TITLES.filter(function (t) { return total >= t.stars; });
    return { held: held[held.length - 1] || null, next: TITLES[held.length] || null };
  }

  // Dates are "YYYY-MM-DD" in the learner's own time zone, so they compare as plain strings.
  function dateString(date) {
    function two(n) { return (n < 10 ? "0" : "") + n; }
    return date.getFullYear() + "-" + two(date.getMonth() + 1) + "-" + two(date.getDate());
  }
  function addDays(day, count) {
    var p = day.split("-").map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2] + count)).toISOString().slice(0, 10);
  }
  function key(phrase) { return "p:" + String(phrase).trim().toLowerCase().replace(/\s+/g, " "); }

  // A copy of the entry at its new level. "best" never goes down; due is null once done.
  function move(entry, stars, due) {
    return {
      phrase: entry.phrase, meaning: entry.meaning, stars: stars,
      best: Math.max(entry.best, stars), due: stars >= MAX_STARS ? null : due,
    };
  }

  // Add an entry for every saved phrase that has none. Entries are never removed, so
  // removing a bookmark and saving it again keeps the stars.
  // wasUsed(phrase): already said correctly in Speak. dueNow: true for phrases saved before reviews existed.
  function sync(items, book, wasUsed, today, dueNow) {
    var next = {}, changed = false;
    Object.keys(items).forEach(function (k) { next[k] = items[k]; });
    book.forEach(function (saved) {
      var k = key(saved.phrase);
      if (Object.prototype.hasOwnProperty.call(next, k)) return;
      var stars = wasUsed(saved.phrase) ? 1 : 0;
      next[k] = { phrase: saved.phrase, meaning: saved.meaning, stars: stars, best: stars, due: dueNow ? today : addDays(today, 1) };
      changed = true;
    });
    return { items: next, changed: changed };
  }

  // A correct use in normal Speak practice only earns the first star. Higher stars need reviews.
  function practised(entry, today) {
    return entry.stars > 0 ? entry : move(entry, 1, addDays(today, 1));
  }

  // result: "clean" (first reply, no peeking), "helped" (after a hint or "Show phrase") or "missed".
  function review(entry, result, today) {
    if (entry.stars >= MAX_STARS) return entry;
    var stars = entry.stars;
    if (stars === 0) stars = result === "missed" ? 0 : 1; // the first star counts even with a hint
    else if (result === "clean") stars += 1;
    else if (result === "missed") stars = Math.max(1, stars - 1);
    var passed = stars > entry.stars;
    var wait = passed && stars < MAX_STARS ? WAIT_DAYS[stars] : 1; // move() drops the date at 5 stars
    return move(entry, stars, addDays(today, wait));
  }

  // Saved phrases due today or earlier: most stars first, then the longest overdue.
  function queue(items, book, today) {
    var seen = {};
    return book.map(function (saved) { return key(saved.phrase); }).filter(function (k) {
      if (seen[k] || !Object.prototype.hasOwnProperty.call(items, k)) return false;
      seen[k] = true;
      return items[k].due !== null && items[k].due <= today;
    }).map(function (k) { return items[k]; }).sort(function (a, b) {
      return b.stars - a.stars || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
    });
  }

  function totalStars(items) {
    return Object.keys(items).reduce(function (sum, k) { return sum + items[k].best; }, 0);
  }

  var rules = {
    MAX_STARS: MAX_STARS, STAGES: STAGES, dateString: dateString, addDays: addDays, key: key,
    sync: sync, practised: practised, review: review, queue: queue, totalStars: totalStars,
    TITLES: TITLES, titles: titles,
  };
  if (typeof module === "object" && module.exports) module.exports = rules;
  else root.ReviewRules = rules;
})(this);
