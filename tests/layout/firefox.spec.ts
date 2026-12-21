import { test } from "@playwright/test";
import { testViewports } from "./viewports";

test.use({ browserName: "firefox" });

testViewports([
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1440, 900],
]);
