const test = require("node:test");
const assert = require("node:assert");
const { ROUTES, match } = require("../shell.js");

test("bảng lệnh tìm được khi gõ không dấu", () => {
  assert.equal(match("kho tu")[0][2], "list");
  assert.equal(match(":on cau sai")[0][2], "review");
  assert.equal(match("").length > 8, true);
  assert.equal(match("zzz").length, 0);
});

test("mọi lệnh đều trỏ tới màn có thật", () => {
  for (const c of match("")) if (c[2] !== "theme" && c[2] !== "rail") assert.ok(ROUTES[c[2]], c[0]);
});
