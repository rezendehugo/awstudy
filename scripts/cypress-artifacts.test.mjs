import assert from "node:assert/strict";
import { join } from "node:path";
import test from "node:test";
import { cypressArtifactEnvironment } from "./cypress-artifacts.mjs";

test("Cypress artifacts default to the test's temporary directory", () => {
  const paths = cypressArtifactEnvironment("/tmp/awstudy-test", {});
  assert.equal(paths.CYPRESS_DOWNLOADS_FOLDER, join("/tmp/awstudy-test", "downloads"));
  assert.equal(paths.CYPRESS_SCREENSHOTS_FOLDER, join("/tmp/awstudy-test", "screenshots"));
  assert.equal(paths.CYPRESS_VIDEOS_FOLDER, join("/tmp/awstudy-test", "videos"));
  assert.equal(paths.CYPRESS_TRASH_ASSETS_BEFORE_RUNS, "false");
});

test("explicit artifact folders are honored without enabling automatic cleanup", () => {
  const paths = cypressArtifactEnvironment("/tmp/awstudy-test", {
    CYPRESS_DOWNLOADS_FOLDER: "/user/reports",
    CYPRESS_SCREENSHOTS_FOLDER: "/user/images",
    CYPRESS_VIDEOS_FOLDER: "/user/videos",
    CYPRESS_TRASH_ASSETS_BEFORE_RUNS: "true",
  });
  assert.equal(paths.CYPRESS_DOWNLOADS_FOLDER, "/user/reports");
  assert.equal(paths.CYPRESS_SCREENSHOTS_FOLDER, "/user/images");
  assert.equal(paths.CYPRESS_VIDEOS_FOLDER, "/user/videos");
  assert.equal(paths.CYPRESS_TRASH_ASSETS_BEFORE_RUNS, "false");
});
