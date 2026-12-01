import assert from "node:assert/strict";
import test from "node:test";
import { readLocalePreference, writeLocalePreference } from "../src/locale.ts";

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    values,
  };
}

test("the main Study Lab defaults to English when no language is saved", () => {
  const storage = memoryStorage();
  const preference = readLocalePreference(storage, "https://study.example/learn?tab=1");
  assert.equal(preference.locale, "en");
  assert.equal(preference.cleanUrl, "/learn?tab=1");
});

test("Portuguese is an explicit persistent preference and legacy canary links still work", () => {
  const storage = memoryStorage();
  const firstVisit = readLocalePreference(storage, "https://study.example/?canary=pt-BR#home");
  assert.deepEqual(firstVisit, { locale: "pt-BR", cleanUrl: "/#home" });

  const reload = readLocalePreference(storage, "https://study.example/");
  assert.equal(reload.locale, "pt-BR");

  writeLocalePreference(storage, "en");
  assert.equal(readLocalePreference(storage, "https://study.example/").locale, "en");
});
