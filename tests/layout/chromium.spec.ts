import { test } from "@playwright/test";
import { testSpacing } from "./spacing";

test.use({ browserName: "chromium" });
testSpacing([
  [450, 320],
  [460, 350],
  [500, 700],
  [501, 700],
  [720, 576],
  [721, 577],
  [820, 1180],
  [1024, 768],
  [1536, 864],
  [1920, 1080],
  [2560, 1440],
  [2560, 1080],
  [3440, 1440],
  [3840, 1080],
  [5120, 1440],
]);
