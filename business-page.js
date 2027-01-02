"use strict";
// Business guides (cloth, medical, sweets, grocery, wedding): keeps the D-Cut rates the same as on the owner's page.
SITE.onChange(() => document.querySelectorAll(".biz-sizes [data-size]").forEach(row => {
  const rate = SITE.rate("d-cut", row.dataset.size, 1000);
  row.querySelector(".biz-rate").textContent = rate ? "₹" + rate.toFixed(2) : "Price on request";
}));
