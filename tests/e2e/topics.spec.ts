import { expect, test } from "@playwright/test";

test("le lien d'evitement place le focus sur le contenu", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: /aller au contenu/i });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.locator("#contenu")).toBeFocused();
  await expect(page).toHaveURL(/#contenu$/);
});

test("reste utilisable au clavier et sans débordement à 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: /aller au contenu/i });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#contenu")).toBeFocused();
  const unavailable = page.getByRole("alert").filter({ hasText: /momentanément indisponibles/i });
  if (await unavailable.isVisible().catch(() => false)) {
    await expect(unavailable).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    return;
  }
  const firstArticle = page.getByRole("article").first();
  await expect(firstArticle).toBeVisible();
  await expect(firstArticle.getByRole("link")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("parcourt la liste puis le detail d'un sujet", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /blog officiel/i })).toBeVisible();
  const unavailable = page.getByRole("alert").filter({ hasText: /momentanément indisponibles/i });
  if (await unavailable.isVisible().catch(() => false)) {
    test.skip(true, "L’API configurée est indisponible; la liste et le détail réels ne peuvent pas être vérifiés.");
  }
  const firstArticle = page.getByRole("article").first();
  await expect(firstArticle).toBeVisible();
  const topicLink = firstArticle.getByRole("link");
  await expect(topicLink).toBeVisible();
  const topicTitle = (await topicLink.innerText()).trim();
  const topicPath = await topicLink.getAttribute("href");
  if (!topicPath) throw new Error("Le sujet doit fournir un lien de détail.");
  await expect(topicLink).toHaveAccessibleName(topicTitle);

  for (const width of [320, 375, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(topicPath);
    await expect(page.getByRole("heading", { level: 1, name: topicTitle })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /commentaires/i })).toBeVisible();

    const overflow = await page.evaluate(() => {
      const overflowing = Array.from(document.querySelectorAll("body *")).some((element) => {
        if (element.getClientRects().length === 0) return false;
        const bounds = element.getBoundingClientRect();
        return bounds.left < -1 || bounds.right > window.innerWidth + 1;
      });
      return {
        documentWidth: document.documentElement.scrollWidth,
        overflowing,
      };
    });
    expect(overflow.documentWidth).toBeLessThanOrEqual(width);
    expect(overflow.overflowing).toBe(false);
  }
});

test("affiche un etat explicite pour un sujet inconnu", async ({ page }) => {
  await page.goto("/topics/sujet-inconnu");
  await expect(page.getByRole("heading", { level: 1, name: /introuvable/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /revenir aux sujets/i })).toBeVisible();
});

test("renvoie un statut HTTP 404 pour un identifiant numérique inconnu", async ({ page }) => {
  const response = await page.goto("/topics/9007199254740991");

  if (response?.status() === 200) {
    const unavailable = page.getByRole("alert").filter({ hasText: /momentanément indisponibles/i });
    if (await unavailable.isVisible().catch(() => false)) {
      test.skip(true, "L’API configurée est indisponible; son 404 ne peut pas être vérifié.");
    }
  }

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: /introuvable/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /revenir aux sujets/i })).toBeVisible();
});

test("la connexion reste utilisable au clavier à 375 px et traite un refus sans succès fictif", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route("**/api/auth/login", async (route) => {
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ error: "Adresse e-mail ou mot de passe incorrect." }),
    });
  });
  await page.goto("/login");

  await expect(page.getByRole("heading", { level: 1, name: "Connexion" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Accueil" })).toBeFocused();
  await page.getByLabel("Adresse e-mail").fill("membre@example.test");
  await page.getByLabel("Mot de passe").fill("synthetic-password");
  await page.getByRole("button", { name: "Se connecter" }).click();

  await expect(page.getByRole("alert")).toHaveText(/adresse e-mail ou mot de passe incorrect/i);
  await expect(page.getByLabel("Adresse e-mail")).toHaveValue("membre@example.test");
  await expect(page.getByLabel("Mot de passe")).toHaveValue("synthetic-password");
  await expect(page.getByText(/connecté avec succès/i)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
