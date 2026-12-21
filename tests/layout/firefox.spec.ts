import { test } from "@playwright/test";
import { testSpacing } from "./spacing";

test.use({ browserName: "firefox" });
testSpacing([
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1440, 900],
]);
