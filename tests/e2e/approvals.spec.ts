import { expect, test } from "@playwright/test";

test("reject reason eases open and approve draws the check", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/ops?role=operator");
  await expect(page.getByRole("button", { name: "Approve", exact: true })).toBeVisible();

  const opened = await page.evaluate(async () => {
    const reveal = document.querySelector(".reject-reveal") as HTMLElement;
    const button = [...document.querySelectorAll("button")].find((item) => item.textContent?.trim() === "Reject");
    const samples: number[] = [];
    button?.click();
    const start = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        samples.push(reveal.getBoundingClientRect().height);
        if (performance.now() - start < 320) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    return samples;
  });
  const peak = Math.max(...opened);
  expect(opened[0]).toBeLessThan(8);
  expect(peak).toBeGreaterThan(30);
  expect(opened.filter((height) => height > 8 && height < peak - 2).length).toBeGreaterThan(2);
  await expect(page.getByRole("textbox", { name: "Why reject" })).toBeVisible();

  const approved = await page.evaluate(async () => {
    const button = document.querySelector("button");
    const approve = [...document.querySelectorAll("button")].find((item) => item.textContent?.trim() === "Approve");
    void button;
    approve?.click();
    const start = performance.now();
    let partial = false;
    let minOffset = Number.POSITIVE_INFINITY;
    let maxOffset = 0;
    await new Promise<void>((resolve) => {
      const tick = () => {
        const path = document.querySelector(".check-draw path");
        if (path) {
          const offset = Number.parseFloat(getComputedStyle(path).strokeDashoffset);
          if (Number.isFinite(offset)) {
            minOffset = Math.min(minOffset, offset);
            maxOffset = Math.max(maxOffset, offset);
            if (offset > 0.15) partial = true;
          }
        }
        if (performance.now() - start < 420) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    const path = document.querySelector(".check-draw path");
    return {
      partial,
      minOffset,
      maxOffset,
      end: path ? getComputedStyle(path).strokeDashoffset : "",
      status: document.querySelector(".approval-status")?.textContent?.trim() ?? "",
      chip: document.querySelector(".approval-chip")?.textContent?.trim() ?? "",
    };
  });

  expect(approved.status).toBe("Approved by Mara Keller");
  expect(approved.chip).toBe("Approved");
  expect(approved.partial).toBe(true);
  expect(approved.maxOffset).toBeGreaterThan(approved.minOffset);
  expect(Number.parseFloat(approved.end)).toBe(0);
});

test("reduced motion shows the finished approval", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ops?role=operator");
  await page.getByRole("button", { name: "Reject", exact: true }).click();
  const reveal = page.locator(".reject-reveal");
  await expect(reveal).toHaveAttribute("data-open", "true");
  const box = await reveal.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThan(30);
  await expect(reveal).toHaveCSS("opacity", "1");

  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.locator(".approval-status")).toHaveText("Approved by Mara Keller");
  await expect(page.locator(".approval-chip").first()).toHaveText("Approved");
  const drawn = await page.locator(".check-draw path").evaluate((path) => ({
    offset: getComputedStyle(path).strokeDashoffset,
    animations: path.getAnimations().length,
  }));
  expect(Number.parseFloat(drawn.offset)).toBe(0);
  expect(drawn.animations).toBe(0);
});

test("one approve button, and the audit log says what it covers", async ({ page }) => {
  await page.goto("/ops?role=operator");
  await expect(page.getByRole("button", { name: /^Approve/ })).toHaveCount(1);
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.locator(".approval-status")).toHaveText("Approved by Mara Keller");
  await page.goto("/log?role=operator");
  await expect(page.getByText("Approved for this request only. The standing rule stays Needs approval.")).toBeVisible();
});
