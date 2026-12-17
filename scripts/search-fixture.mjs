export async function waitForResults(page, query) {
  await page.waitForFunction(q => {
    const body = document.querySelector("#smart-search-modal .ss-body");
    return body && !body.inert && body.dataset.query === q;
  }, query.trim());
}

export async function search(page, query) {
  await page.fill("#smart-search-input", query);
  await waitForResults(page, query);
}
