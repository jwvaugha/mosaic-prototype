import { expect, test, type Page } from "@playwright/test"

// Dashboard, case pages, archiving and deleting (Figma: Version 3 flows 1, 3.1,
// 4 and 5).

const card = (page: Page, label: string) => page.getByRole("article", { name: `Case ${label}` })

test("dashboard: one card per case; earlier versions, Regions and the file popover open in place", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("./#/dashboard")
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect(page.getByText("4 cases · newest activity first")).toBeVisible()
  await expect(card(page, "A-024").getByText("Not saved to a file yet")).toBeVisible()
  await expect(card(page, "A-016").getByText("Saved in MOSAIC")).toBeVisible()
  await expect(card(page, "A-031").getByText("Saved as a file")).toBeVisible()
  await page.screenshot({ path: "e2e/.shots/dashboard.png" })

  await card(page, "A-016").getByRole("button", { name: "Show 2 earlier versions" }).click()
  await expect(card(page, "A-016").getByText("Version 1", { exact: true })).toBeVisible()
  await card(page, "A-016").getByRole("button", { name: "Show Regions" }).first().click()
  await expect(card(page, "A-016").getByText(/Cranium · Mandible · Dentition · Upper limb/).first()).toBeVisible()

  await card(page, "A-031").getByRole("button", { name: "Open from file…" }).click()
  await expect(page.getByText("Case A-031 is saved as a file")).toBeVisible()
  await expect(page.getByRole("button", { name: "Start Version 3 from it" })).toBeVisible()
  await page.waitForTimeout(300)
  await page.screenshot({ path: "e2e/.shots/dashboard-open-file.png" })
})

test("archive from the ⋯ menu, undo, then archive and bring it back from Archived cases", async ({ page }) => {
  await page.goto("./#/dashboard")
  await card(page, "A-031").getByRole("button", { name: "More for case A-031" }).click()
  await page.getByRole("menuitem", { name: "Archive case" }).click()
  await expect(page.getByRole("alertdialog", { name: "Archive case A-031?" })).toBeVisible()
  await page.getByRole("button", { name: "Archive case" }).click()
  await expect(card(page, "A-031")).toHaveCount(0)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(card(page, "A-031")).toBeVisible()

  await card(page, "A-031").getByRole("button", { name: "More for case A-031" }).click()
  await page.getByRole("menuitem", { name: "Archive case" }).click()
  await page.getByRole("button", { name: "Archive case" }).click()
  await page.getByRole("link", { name: "Show 3 archived cases" }).click()
  await expect(page.getByRole("heading", { name: "Archived cases" })).toBeVisible()
  await card(page, "A-031").getByRole("button", { name: "Unarchive" }).click()
  await expect(card(page, "A-031")).toHaveCount(0)
  await page.getByRole("link", { name: "Back to dashboard" }).click()
  await expect(card(page, "A-031")).toBeVisible()
})

test("case page: delete a version leaves a trace; deleting a case returns to the dashboard", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("./#/dashboard")
  await card(page, "A-016").getByRole("link", { name: /Case history/ }).click()
  await expect(page.getByRole("heading", { name: "Case A-016" })).toBeVisible()
  await expect(page.getByText(/Postcranial remains recovered 18 Nov\. Entered Upper limb/)).toBeVisible()
  await page.screenshot({ path: "e2e/.shots/case-page.png" })

  await page.getByRole("button", { name: "More for Version 1" }).click()
  await page.getByRole("menuitem", { name: "Delete Version 1…" }).click()
  await expect(page.getByRole("alertdialog", { name: "Delete Version 1 of case A-016?" })).toBeVisible()
  await page.getByRole("button", { name: "Delete Version 1" }).click()
  await expect(page.getByText(/Deleted .* by Analyst JV/)).toBeVisible()
  await expect(page.getByText(/2 versions, 1 deleted/)).toBeVisible()

  await page.goto("./#/case/a-031")
  await expect(page.getByText("Change notes are in your file, not in MOSAIC")).toBeVisible()
  await page.screenshot({ path: "e2e/.shots/case-page-file.png" })
  await page.getByRole("button", { name: "More for case A-031" }).click()
  await page.getByRole("menuitem", { name: /Delete case A-031/ }).click()
  await expect(page.getByText(/Your file A-031_v2\.mos isn't touched/)).toBeVisible()
  await page.getByRole("button", { name: "Delete case A-031" }).click()
  await expect(page).toHaveURL(/#\/dashboard$/)
  await expect(card(page, "A-031")).toHaveCount(0)
})

test("a case you start shows on the dashboard; Resume editing opens it", async ({ page }) => {
  await page.goto("./?dim=0#/dashboard")
  await page.getByRole("button", { name: "New case" }).click()
  await page.getByLabel("Case label").fill("MSUFAL016-26")
  await page.getByLabel("Analyst").fill("JV")
  await page.getByRole("button", { name: "Continue" }).click()
  await page.getByRole("button", { name: /Start data entry/ }).click()
  await expect(page.getByTestId("footer-case")).toHaveText("MSUFAL016-26")
  await expect(page.getByText("Not saved to a file yet · only in this browser")).toBeVisible()

  await page.getByRole("link", { name: "Dashboard" }).click()
  await expect(page.getByText("5 cases · newest activity first")).toBeVisible()
  await card(page, "MSUFAL016-26").getByRole("button", { name: "Resume editing" }).click()
  await expect(page.getByTestId("footer-case")).toHaveText("MSUFAL016-26")

  // A made-up case opens on its own Regions.
  await page.getByRole("link", { name: "Dashboard" }).click()
  await card(page, "A-016").getByRole("button", { name: "Resume editing" }).click()
  await expect(page.getByTestId("footer-case")).toHaveText("A-016")
  await expect(page.getByText("Saved in MOSAIC")).toBeVisible()
})
