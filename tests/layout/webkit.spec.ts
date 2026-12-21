import { test } from "@playwright/test";
import { testViewports } from "./viewports";

test.use({ browserName: "webkit", isMobile: true, hasTouch: true });

testViewports([
  [320, 390],
  [390, 390],
  [320, 480],
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [430, 932],
  [450, 340],
  [480, 320],
  [480, 360],
  [568, 320],
  [667, 375],
  [844, 390],
  [915, 412],
  [768, 1024],
  [1024, 1366],
]);
