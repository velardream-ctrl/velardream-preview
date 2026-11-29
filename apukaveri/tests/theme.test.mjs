import test from "node:test";
import assert from "node:assert/strict";
import { resolveTheme, normalizeThemeMode } from "../theme.mjs";
test("automatic appearance follows device-local 07:00 and 20:00 boundaries", () => {
  for (const [hour, minute, expected] of [[0,0,"dark"],[6,59,"dark"],[7,0,"light"],[19,59,"light"],[20,0,"dark"],[23,59,"dark"]])
    assert.equal(resolveTheme("auto",new Date(2026,10,29,hour,minute)),expected);
});
test("manual mode overrides time, invalid preferences fall back to auto", () => {
  assert.equal(resolveTheme("light",new Date(2026,10,29,23)),"light");
  assert.equal(resolveTheme("dark",new Date(2026,10,29,12)),"dark");
  assert.equal(normalizeThemeMode(null),"auto");
  assert.equal(normalizeThemeMode("invalid"),"auto");
});
