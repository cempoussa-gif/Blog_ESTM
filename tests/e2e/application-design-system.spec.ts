import { expect, test } from "@playwright/test";

const widths = [320, 375, 768, 1024];

const publicPages = [
  { path: "/", heading: /blog officiel de l’estm/i },
  { path: "/login", heading: "Connexion" },
  { path: "/route-inconnue-de-test", heading: /sujet introuvable/i },
] as const;

function contrastRatio(foreground: string, background: string): number {
  function luminance(color: string): number {
    const channels = color.match(/\d+(?:\.\d+)?/g)?.slice(0, 3).map(Number);
    if (!channels || channels.length !== 3) {
      throw new Error(`Couleur CSS non prise en charge pour le calcul de contraste : ${color}`);
    }
    const [red, green, blue] = channels.map((channel) => {
      const normalized = channel / 255;
      return normalized <= 0.04045
        ? normalized / 12.92
        : ((normalized + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  }

  const values = [luminance(foreground), luminance(background)].sort((left, right) => right - left);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("les pages publiques restent lisibles et sans débordement aux largeurs prévues", async ({ page }) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });

    for (const route of publicPages) {
      await page.goto(route.path);
      const heading = page.getByRole("heading", { level: 1, name: route.heading });
      await expect(heading).toBeVisible();

      const headingColors = await heading.evaluate((element) => {
        const foreground = getComputedStyle(element).color;
        let background = "rgba(0, 0, 0, 0)";
        let ancestor: Element | null = element;
        while (ancestor && background === "rgba(0, 0, 0, 0)") {
          background = getComputedStyle(ancestor).backgroundColor;
          if (background === "transparent") background = "rgba(0, 0, 0, 0)";
          ancestor = ancestor.parentElement;
        }
        return { foreground, background };
      });
      expect(headingColors.foreground).toBe("rgb(23, 43, 77)");
      expect(contrastRatio(headingColors.foreground, headingColors.background)).toBeGreaterThanOrEqual(4.5);

      const overflow = await page.evaluate(() => {
        const overflowing = Array.from(document.querySelectorAll("body *"))
          .filter((element) => {
            if (element.getClientRects().length === 0) return false;
            const bounds = element.getBoundingClientRect();
            return bounds.left < -1 || bounds.right > window.innerWidth + 1;
          })
          .map((element) => element.tagName.toLowerCase());
        return {
          documentWidth: document.documentElement.scrollWidth,
          overflowing,
        };
      });
      expect(overflow.documentWidth).toBeLessThanOrEqual(width);
      expect(overflow.overflowing).toEqual([]);

      if (route.path === "/login") {
        const submit = page.getByRole("button", { name: "Se connecter" });
        const buttonColors = await submit.evaluate((element) => ({
          foreground: getComputedStyle(element).color,
          background: getComputedStyle(element).backgroundColor,
        }));
        expect(contrastRatio(buttonColors.foreground, buttonColors.background)).toBeGreaterThanOrEqual(4.5);

        const email = page.getByLabel("Adresse e-mail");
        const fieldColors = await email.evaluate((element) => ({
          border: getComputedStyle(element).borderTopColor,
          background: getComputedStyle(element).backgroundColor,
        }));
        expect(contrastRatio(fieldColors.border, fieldColors.background)).toBeGreaterThanOrEqual(3);

        await page.keyboard.press("Tab");
        await expect(page.getByRole("link", { name: "Accueil" })).toBeFocused();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Tab");
        await expect(email).toBeFocused();
        await expect(email).toHaveCSS("outline-style", "solid");
        await expect(email).toHaveCSS("outline-color", "rgb(24, 66, 138)");
      }
    }
  }
});

test("le lien d’évitement reste visible et le mouvement respecte la préférence système", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: /aller au contenu/i });
  await expect(skipLink).toBeFocused();
  const transitionDuration = await skipLink.evaluate((element) => getComputedStyle(element).transitionDuration);
  const durationInSeconds = Number.parseFloat(transitionDuration);
  expect(durationInSeconds).toBeLessThanOrEqual(0.001);
});
