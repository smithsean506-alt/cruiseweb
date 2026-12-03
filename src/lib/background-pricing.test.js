import { expect, test } from "bun:test";
import { BACKGROUND_CURRENCY, BACKGROUND_PRICE_AMOUNT, BACKGROUND_PRICE_LABEL } from "./background-pricing.ts";

test("custom background access costs a one-time R99 in rand", () => {
  expect(BACKGROUND_PRICE_AMOUNT).toBe("99.00");
  expect(BACKGROUND_PRICE_LABEL).toBe("R99");
  expect(BACKGROUND_CURRENCY).toBe("ZAR");
});