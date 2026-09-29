import { expect, test } from "@playwright/test";

// Guarantees of the public static publication (npm run build:static).

test("latest edition shows developments with sources and provenance", async ({
	page,
}) => {
	await page.goto("/");
	await expect(
		page.getByRole("heading", { name: /developments/i }),
	).toBeVisible();
	const sources = page
		.getByRole("list", { name: "Sources" })
		.first()
		.getByRole("link");
	await expect(sources.first()).toHaveAttribute(
		"href",
		/^https:\/\/github\.com\//,
	);
	await expect(
		page.getByRole("heading", { name: /how this edition was made/i }),
	).toBeVisible();
});

test("no operator controls are exposed", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
	await expect(
		page.getByRole("button", { name: /generate|refresh/i }),
	).toHaveCount(0);
	await page.goto("/admin");
	await expect(
		page.getByRole("heading", { name: "Not part of the public edition" }),
	).toBeVisible();
});

test("legacy editions are labeled in the archive", async ({ page }) => {
	await page.goto("/briefings");
	await expect(page.getByText("Legacy", { exact: true }).first()).toBeVisible();
});

test("published data is static JSON", async ({ request }) => {
	const r = await request.get("/data/briefings.json");
	expect(r.ok()).toBeTruthy();
	const body = await r.json();
	expect(body.total).toBeGreaterThan(0);
});
