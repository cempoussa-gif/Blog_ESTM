import { expect, test } from "@playwright/test";

function relativeLuminance(color: string) {
  const channels = color.match(/\d+(?:\.\d+)?/g);
  if (!channels || channels.length < 3) {
    throw new Error(`Expected an RGB color, received: ${color}`);
  }

  const linear = channels.slice(0, 3).map((channel) => {
    const value = Number(channel) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * Number(linear[0]) + 0.7152 * Number(linear[1]) + 0.0722 * Number(linear[2]);
}

function contrastRatio(foreground: string, background: string) {
  const luminances = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (first, second) => second - first,
  );
  return (Number(luminances[0]) + 0.05) / (Number(luminances[1]) + 0.05);
}

test("présente les composants et les états de la galerie ESTM", async ({ page }) => {
  await page.goto("/design-system");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Une identité claire pour apprendre et entreprendre.",
    }),
  ).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Navigation principale de démonstration" }))
    .toBeVisible();
  await expect(page.getByRole("heading", { name: "Boutons et états" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cartes" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Champs et validation" })).toBeVisible();
  await expect(page.getByText("Adresse e-mail : vérifiez le format saisi.")).toBeVisible();
  await expect(page.getByRole("table", { name: /exemples de départements/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Modal · aperçu statique" })).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(page.locator(".ds-tab")).toHaveCount(3);

  const footerBackground = await page.locator(".ds-footer").evaluate(
    (footer) => getComputedStyle(footer).backgroundColor,
  );
  const footerHeading = await page.locator(".ds-footer h2").evaluate(
    (heading) => getComputedStyle(heading).color,
  );
  const footerEyebrow = await page.locator(".ds-footer .ds-eyebrow").evaluate(
    (eyebrow) => getComputedStyle(eyebrow).color,
  );
  expect(contrastRatio(footerHeading, footerBackground)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(footerEyebrow, footerBackground)).toBeGreaterThanOrEqual(4.5);
});

test("menu dropdown et focus restent visibles au clavier de 320 à 1024 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/design-system");

  const skipLink = page.getByRole("link", { name: "Aller au contenu de la démonstration" });
  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page.locator("#ds-main")).toBeFocused();

  const accordion = page.getByText("Comment fonctionne cet exemple ?");
  await accordion.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".ds-accordion")).toHaveAttribute("open", "");

  const hero = page.locator(".ds-hero");
  const heroLink = hero.getByRole("link", { name: "Explorer les formations" });
  await heroLink.focus();
  await expect(heroLink).toHaveCSS("outline-style", "solid");
  await expect(hero).toHaveCSS("overflow-x", "visible");
  await expect(hero).toHaveCSS("overflow-y", "visible");

  const dropdown = page.locator(".ds-nav-dropdown");
  const dropdownSummary = dropdown.locator("summary");
  const dropdownMenu = dropdown.locator(":scope > ul");

  for (const width of [320, 375, 768, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await dropdown.evaluate((element: HTMLDetailsElement) => {
      element.open = false;
    });
    await dropdownSummary.click();
    await expect(dropdown).toHaveAttribute("open", "");
    await expect(dropdownMenu).toBeVisible();

    const menuBounds = await dropdownMenu.evaluate((menu) => {
      const { bottom, left, right, top } = menu.getBoundingClientRect();
      return { bottom, left, right, top };
    });
    expect(menuBounds.left, `dropdown left should fit at ${width}px`).toBeGreaterThanOrEqual(0);
    expect(menuBounds.right, `dropdown right should fit at ${width}px`).toBeLessThanOrEqual(width);
    expect(menuBounds.top, `dropdown top should fit at ${width}px`).toBeGreaterThanOrEqual(0);
    expect(menuBounds.bottom, `dropdown bottom should fit at ${width}px`).toBeLessThanOrEqual(800);

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      `document width should fit viewport width ${width}px`,
    ).toBeLessThanOrEqual(width);
    expect(
      await page.locator(".estm-design-system").evaluate((root) => root.scrollWidth),
      `design system content should fit viewport width ${width}px`,
    ).toBeLessThanOrEqual(width);
  }
});
