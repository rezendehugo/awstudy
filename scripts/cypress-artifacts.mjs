import { join } from "node:path";

// Keep Cypress's automatic asset cleanup away from user-owned files.
export function cypressArtifactEnvironment(testDirectory, environment) {
  return {
    CYPRESS_DOWNLOADS_FOLDER: environment.CYPRESS_DOWNLOADS_FOLDER || join(testDirectory, "downloads"),
    CYPRESS_SCREENSHOTS_FOLDER: environment.CYPRESS_SCREENSHOTS_FOLDER || join(testDirectory, "screenshots"),
    CYPRESS_VIDEOS_FOLDER: environment.CYPRESS_VIDEOS_FOLDER || join(testDirectory, "videos"),
    CYPRESS_TRASH_ASSETS_BEFORE_RUNS: "false",
  };
}
