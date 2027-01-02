import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
const failures = [];
const expect = (ok, message) => { if (!ok) failures.push(message); };
try {
  for (const width of [1440, 1280, 390, 320]) {
    const height = ({1440:900,1280:720,390:844,320:640})[width];
    const page = await browser.newPage({ viewport: {width, height}, reducedMotion: "reduce", hasTouch: width < 500 });
    page.on("pageerror", e => failures.push(String(e)));
    page.setDefaultTimeout(5000);
    await page.goto("http://127.0.0.1:4173/");
    await page.locator(".timeline").first().waitFor();
    const read = (selectors) => page.evaluate(selectors => {
      // Composite inherited translucent backgrounds in a one-pixel sRGB canvas.
      const pixel = document.createElement("canvas").getContext("2d", {willReadFrequently:true});
      const lum = () => {
        const [r,g,b] = pixel.getImageData(0,0,1,1).data.slice(0,3).reduce((a,c) => {
          const n = c / 255;
          a.push(n < 0.04045 ? n/12.92 : ((n+0.055)/1.055)**2.4);
          return a;
        }, []);
        return 0.2126*r + 0.7152*g + 0.0722*b;
      };
      function paint(color) { pixel.fillStyle=color; pixel.fillRect(0,0,1,1); }
      return selectors.map(sel => {
        const nodes=[...document.querySelectorAll(sel)].filter(el => el.getBoundingClientRect().width);
        if (!nodes.length) return null;
        const ratios=nodes.map(el => {
          const stack=[];
          for(let p=el;p;p=p.parentElement) stack.unshift(getComputedStyle(p).backgroundColor);
          paint("white");
          stack.forEach(paint);
          const bg=lum();
          paint(getComputedStyle(el).color);
          const fg=lum();
          return (Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05);
        });
        const e=nodes[0];
        const {left:x,top:y,right:r,bottom:b,height:h}=e.getBoundingClientRect();
        return { x,y,r,b,h, contrast:+Math.min(...ratios).toFixed(3), clipped:e.scrollWidth>e.clientWidth+1,
          ms:parseFloat(getComputedStyle(e).transitionDuration)*1000 };
      });
    }, selectors);
    for (const theme of ["dark","light"]) {
      if (theme === "light") await page.evaluate(() => document.querySelector("#theme-toggle").click());
      await page.waitForFunction(t => document.documentElement.dataset.theme === t, theme);
      await page.waitForTimeout(160);
      const tag = width + " " + theme;
      const [save,snap,section,meter,btn,menu]=await read(["#save-pill","#timeline-step",".section-flag",".meter-badge","button:not(:disabled)",".menu summary"]);
      console.log(tag, "save contrast", save?.contrast, "snap height", snap?.h);
      expect(save && save.contrast >=4.5 && save.x>=0 && save.r<=width,tag+" save");
      expect(snap && snap.x>=0 && snap.r<=width && (width>500 || snap.h>=44),tag+" snap");
      expect(section && meter && section.b<=meter.y,tag+" ruler");
      expect(btn?.ms < 1 && (!menu || menu.ms < 1),tag+" motion");
      if (width < 500) {
        const control = page.locator("#timeline-step");
        const hittable = await control.evaluate(el => {
          const r = el.getBoundingClientRect();
          return [r.left+5, r.right-5].every(x => [r.top+5, r.bottom-5].every(y =>
            document.elementFromPoint(x,y) === el));
        });
        expect(hittable, tag+" Snap hit area");
        await control.evaluate(el => {
          el.dataset.taps = "0";
          el.addEventListener("click", () => el.dataset.taps = String(Number(el.dataset.taps)+1), { once:true });
        });
        await control.tap();
        await page.keyboard.press("Escape");
        expect(await control.getAttribute("data-taps") === "1", tag+" Snap tap");
        await control.selectOption("beat");
        await control.focus();
        // Native select arrow behavior depends on the host OS. Exercise
        // keyboard type-ahead and the real change handler instead.
        await page.keyboard.press("o");
        expect(await control.inputValue() === "off", tag+" Snap keyboard");
        await control.selectOption("beat");
      }
      if (width>500) {
        await page.click('[data-act="dock"][data-name="FX Rack"]');
        await page.locator(".fx-view-tab").first().waitFor();
        // A Playwright click would scroll the tab into view, concealing
        // regressions where the footer covers the initial navigation.
        const visible = await page.locator(".fx-view-switch").evaluate(el => {
          const r = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.left+16, r.top+r.height/2));
        });
        expect(visible, tag+" FX navigation covered before scroll");
        await page.click('[data-act="fx-view-mode"][data-fx-view="synth"]');
        const [tab,primary,strip]=await read([".fx-view-tab.is-active",".synth-btn-primary",".trust-meter-strip"]);
        console.log(tag, "FX tab contrast", tab?.contrast, "tab bottom", tab?.b);
        expect(tab && tab.contrast>=4.5 && tab.b < height,tag+" tab");
        expect(primary && primary.contrast>=4.5,tag+" primary");
        await page.click('[data-view="melody"]');
        await page.locator(".mel-gutter-degree").first().waitFor();
        const [degree,octave,chord]=await read([".mel-gutter-degree",".mel-octave-anchor",".mel-chord-source"]);
        console.log(tag, "min melody contrast", Math.min(degree?.contrast, octave?.contrast));
        expect(degree?.contrast>=4.5 && octave?.contrast>=4.5,tag+" melody");
        expect(chord && !chord.clipped,tag+" chord");
        await page.evaluate(()=>document.querySelector('[data-view="studio"]')?.click());
        await page.locator(".timeline").first().waitFor();
      }
    }
    await page.close();
  }
  assert.deepEqual(failures,[]);
} finally { await browser.close(); }
