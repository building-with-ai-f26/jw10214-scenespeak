// Free check of the spaced-review rules: no server, no AI. Run: node tests/review-rules-check.js
const assert = require("assert");
const R = require("../app/review-rules.js");

let count = 0;
function check(name, fn) { fn(); count++; console.log("ok - " + name); }
const entry = (stars, best = stars) => ({ phrase: "jump in", meaning: "join", stars, best, due: "2026-03-10" });
const today = "2026-03-10";

check("dates cross months and leap days", () => {
  assert.strictEqual(R.addDays("2026-12-31", 1), "2027-01-01");
  assert.strictEqual(R.addDays("2028-02-28", 1), "2028-02-29");
  assert.strictEqual(R.dateString(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});

check("clean reviews climb 1, 3, 7, 14 days apart, then stop", () => {
  let e = entry(1), day = today;
  const seen = [];
  while (e.due !== null) {
    e = R.review(e, "clean", day);
    seen.push([e.stars, e.due]);
    day = e.due;
  }
  assert.deepStrictEqual(seen, [[2, "2026-03-13"], [3, "2026-03-20"], [4, "2026-04-03"], [5, null]]);
  assert.strictEqual(R.review(e, "missed", day), e);
});

check("a hint keeps the stars and comes back tomorrow", () => {
  assert.deepStrictEqual(R.review(entry(3), "helped", today), { ...entry(3), due: "2026-03-11" });
});

check("a miss loses one star, never below 1, and never lowers the best", () => {
  assert.deepStrictEqual(R.review(entry(3), "missed", today), { ...entry(2, 3), due: "2026-03-11" });
  assert.strictEqual(R.review(entry(1), "missed", today).stars, 1);
});

check("a saved phrase earns its first star even with a hint", () => {
  assert.strictEqual(R.review(entry(0), "helped", today).stars, 1);
  assert.strictEqual(R.review(entry(0), "clean", today).stars, 1);
  assert.deepStrictEqual(R.review(entry(0), "missed", today), { ...entry(0), due: "2026-03-11" });
});

check("Speak practice gives only the first star", () => {
  assert.deepStrictEqual(R.practised(entry(0), today), { ...entry(1), due: "2026-03-11" });
  const e = entry(2);
  assert.strictEqual(R.practised(e, today), e);
});

check("phrases saved before reviews existed are due at once", () => {
  const book = [{ phrase: "Jump In", meaning: "join" }, { phrase: "circle back", meaning: "return" }];
  const out = R.sync({}, book, (p) => p === "circle back", today, true);
  assert.strictEqual(out.changed, true);
  assert.deepStrictEqual(Object.values(out.items).map((e) => [e.stars, e.due]), [[0, today], [1, today]]);
});

check("new saves are due tomorrow, and stars survive removing and saving again", () => {
  const first = R.sync({ [R.key("jump in")]: entry(3) }, [{ phrase: "way back", meaning: "long ago" }], () => false, today, false);
  assert.strictEqual(first.items[R.key("way back")].due, "2026-03-11");
  assert.strictEqual(first.items[R.key("jump in")].stars, 3); // not in the book any more, still kept
  const again = R.sync(first.items, [{ phrase: "  jump   IN ", meaning: "join" }], () => false, today, false);
  assert.strictEqual(again.changed, false);
  assert.strictEqual(R.totalStars(again.items), 3);
});

check("a phrase named like an object property is handled", () => {
  const out = R.sync({}, [{ phrase: "constructor", meaning: "x" }], () => false, today, false);
  assert.strictEqual(out.changed, true);
});

check("the queue holds due saved phrases, most stars first, then longest overdue", () => {
  const item = (phrase, stars, due) => [R.key(phrase), { phrase, meaning: "", stars, best: stars, due }];
  const items = Object.fromEntries([
    item("later", 4, "2026-03-11"), item("new", 1, today), item("old", 1, "2026-03-01"),
    item("strong", 3, today), item("done", 5, null), item("removed", 2, today),
  ]);
  const book = ["new", "later", "old", "strong", "done", "New"].map((phrase) => ({ phrase, meaning: "" }));
  assert.deepStrictEqual(R.queue(items, book, today).map((e) => e.phrase), ["strong", "old", "new"]);
});

check("titles unlock at 10, 30, 80 and 200 total stars", () => {
  const names = (total) => { const t = R.titles(total); return [t.held && t.held.name, t.next && t.next.name]; };
  assert.deepStrictEqual(names(9), [null, "First Words"]);
  assert.deepStrictEqual(names(10), ["First Words", "Meeting Regular"]);
  assert.deepStrictEqual(names(200), ["Room Leader", null]);
});

console.log(count + " checks passed.");
