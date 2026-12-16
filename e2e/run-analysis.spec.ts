import { expect, test } from "@playwright/test"

// Run analysis leads to results: made up for now, and it leads back.
test("Run analysis opens made-up results for what was entered, and the case shows it as analysed", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("./?dim=0#/new-case")
  await page.getByLabel("Case label").fill("RUN-01")
  await page.getByLabel("Analyst").fill("JV")
  await page.getByRole("button", { name: "Continue" }).click()
  await page.getByRole("button", { name: /Start data entry/ }).click()

  // Two cranial measurements, then Analyze → Run analysis.
  const field = page.locator("[data-variable] input").first()
  await field.click()
  await field.fill("180")
  await page.keyboard.press("Enter")
  await page.locator("[data-variable] input").nth(1).fill("140")
  await page.getByRole("button", { name: "Analyze", exact: true }).click()
  await page.getByRole("button", { name: "Run analysis" }).click()

  await expect(page.getByRole("heading", { name: "Results" })).toBeVisible()
  await expect(page.getByText("Made-up results.")).toBeVisible()
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText("Dashboard / Case RUN-01 / Results")
  // Only cranial data: no age or stature evidence.
  await expect(page.getByText(/not enough evidence/i).first()).toBeVisible()
  await page.screenshot({ path: "e2e/.shots/results-from-run.png" })
  const first = await page.getByRole("region", { name: "Summary" }).innerText()

  // A reload shows the same run.
  await page.reload()
  await expect.poll(() => page.getByRole("region", { name: "Summary" }).innerText()).toBe(first)

  await page.getByRole("link", { name: "Back to Workup" }).click()
  await expect(page.getByTestId("footer-case")).toHaveText("RUN-01")
  // What was entered is still there.
  await expect(page.locator("[data-variable] input").first()).toHaveValue("180")

  // The dashboard shows the case analysed, and its results are the same run.
  await page.getByRole("link", { name: "Dashboard" }).click()
  await page.locator("article, li, div").filter({ hasText: "RUN-01" }).getByRole("button", { name: "View results" }).first().click()
  await expect.poll(() => page.getByRole("region", { name: "Summary" }).innerText()).toBe(first)
  await expect(page.getByRole("link", { name: "Back to dashboard" })).toBeVisible()
})

test("controls for planned features say so", async ({ page }) => {
  await page.goto("./?dim=0#/")
  await page.getByRole("button", { name: "About", exact: true }).click()
  await expect(page.getByText("About: planned")).toBeVisible()
  await page.getByRole("button", { name: "Download progress" }).click()
  await expect(page.getByText("Download progress: planned")).toBeVisible()
  await page.getByRole("button", { name: "Profile" }).click()
  await page.getByRole("menuitem", { name: "Profile and settings" }).click()
  await expect(page.getByText("Profile and settings: planned")).toBeVisible()
})
