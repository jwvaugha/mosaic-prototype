import { expect, test } from "@playwright/test"

// New case → Inventory → data entry (Figma: "In context: Inventory → Data
// entry", 00–02).
test("a new case: label and Analyst, then the Regions ticked at Inventory become the Workup", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("./?dim=0#/new-case")

  // MOSAIC's label is selected, so typing replaces it.
  const label = page.getByLabel("Case label")
  await expect(label).toBeFocused()
  await expect(label).toHaveValue(/^M-\d{4}-\d{3}$/)
  await expect(page.getByText("DPAA-safe")).toBeVisible()
  await page.screenshot({ path: "e2e/.shots/new-case.png" })

  // Analyst is required.
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page.getByText("Enter the analyst's name or initials.")).toBeVisible()
  await expect(page.getByLabel("Analyst")).toBeFocused()

  await label.fill("MSUFAL016-26")
  await page.getByLabel("Analyst").fill("K. W.")
  await page.getByRole("button", { name: "Change for this case" }).click()
  await page.getByRole("radio", { name: /Keep my case history/ }).click()
  await expect(page.getByText("Not saved yet · will be kept on the server")).toBeVisible()
  await page.screenshot({ path: "e2e/.shots/new-case-storage.png" })
  await page.getByRole("button", { name: "Use my default" }).click()
  await page.getByRole("button", { name: "Continue" }).click()

  // Inventory: everything ticked to start.
  await expect(page.getByRole("heading", { name: "Which Regions are present?" })).toBeVisible()
  await expect(page.getByTestId("footer-case")).toHaveText("MSUFAL016-26")
  await expect(page.getByTestId("ticked-count")).toHaveText("8 of 8 ticked")
  await expect(page.getByRole("button", { name: "Download progress" })).toBeDisabled()

  // Pointing at a row lights its Region on the figure, and the reverse.
  await page.getByText("Pelvis", { exact: true }).hover()
  await expect(page.locator('[data-testid=homunculus] g.region[data-region="pelvis"]')).toHaveClass(/is-hover/)
  await page.locator('[data-testid=homunculus] g.region[data-region="cranium"]').hover()
  await expect(page.locator("li", { hasText: "Cranium" }).first()).toHaveClass(/bg-muted/)

  // Clicking the figure unticks; the list follows.
  await page.locator('[data-testid=homunculus] g.region[data-region="cranium"]').click()
  await expect(page.getByRole("checkbox").first()).not.toBeChecked()
  await page.getByText("Upper limb", { exact: true }).click()
  await page.getByText("Whole skeleton", { exact: true }).click()
  await expect(page.getByTestId("ticked-count")).toHaveText("5 of 8 ticked")
  await expect(page.getByText(/Data entry starts at Mandible · Metric · 3 Regions not in this Workup/)).toBeVisible()
  await page.mouse.move(0, 0)
  await page.screenshot({ path: "e2e/.shots/inventory.png" })

  // Clear all leaves nothing to start.
  await page.getByRole("button", { name: "Clear all" }).click()
  await expect(page.getByRole("button", { name: /Start data entry/ })).toBeDisabled()
  await page.getByRole("button", { name: "Select all" }).click()
  await page.getByRole("checkbox").first().click() // Cranium out again
  await page.getByRole("button", { name: /Start data entry/ }).click()

  // Data entry opens on Mandible, with Cranium left out of the Workup.
  await expect(page).toHaveURL(/#\/workup$/)
  await expect(page.getByTestId("footer-case")).toHaveText("MSUFAL016-26")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Mandible")
  await page.screenshot({ path: "e2e/.shots/inventory-to-data-entry.png" })

  // The pencil in the footer goes back to the case details, still filled in.
  await page.goto("./#/inventory")
  await page.getByRole("button", { name: "Rename case" }).click()
  await expect(page.getByLabel("Analyst")).toHaveValue("K. W.")
})

test("Inventory without a case starts one", async ({ page }) => {
  await page.goto("./#/inventory")
  await expect(page).toHaveURL(/#\/new-case$/)
})
