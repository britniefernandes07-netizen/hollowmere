// src/core/settings.js — player settings, saved on this device
const KEY = 'hollowmere-settings';
export const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

const DEFAULTS = {
  music: 70,          // 0–100
  sfx: 80,            // 0–100
  sens: 100,          // camera sensitivity, 20–200
  q: IS_TOUCH ? 1 : 2, // picture quality: 0 low, 1 balanced, 2 high
  rain: 1,            // 1 on, 0 off
};

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch (e) { return {} }
}

export const SETTINGS = Object.assign({}, DEFAULTS, load());

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(SETTINGS)) } catch (e) { }
}
