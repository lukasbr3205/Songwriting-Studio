// Lightweight singleton contextual tooltip engine for Pocket Rehearsal.
// - Shows on hover (350ms) and keyboard focus (100ms) for any [data-tooltip] control
// - Renders optional verified shortcut badge from [data-shortcut]
// - Dismisses on Escape, pointerleave, blur, click, scroll, and redraw (dismissTooltip)
// - Positions away from the pointer and .playhead, clamped strictly inside the viewport
// - Preserves aria-label untouched and toggles only the "pr-tooltip" token in aria-describedby

const TIP_ID = "pr-tooltip";
const SHOW_HOVER_MS = 350;
const SHOW_FOCUS_MS = 80;
const HIDE_GRACE_MS = 60;
const EDGE_PAD = 8;
const GAP = 8;

let initialized = false;
let tipEl: HTMLDivElement | null = null;
let activeTarget: HTMLElement | null = null;
let showTimer: number | null = null;
let hideTimer: number | null = null;
let lastPointerX = -9999;
let lastPointerY = -9999;

function clearTimers() {
  if (showTimer !== null) {
    window.clearTimeout(showTimer);
    showTimer = null;
  }
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer);
    hideTimer = null;
  }
}

function ensureTip(): HTMLDivElement {
  if (tipEl && tipEl.isConnected) return tipEl;
  const existing = document.getElementById(TIP_ID);
  if (existing instanceof HTMLDivElement) {
    tipEl = existing;
    return tipEl;
  }
  const el = document.createElement("div");
  el.id = TIP_ID;
  el.className = "pr-tooltip";
  el.setAttribute("role", "tooltip");
  el.hidden = true;
  document.body.appendChild(el);
  tipEl = el;
  return el;
}

function attachDescribedBy(target: HTMLElement) {
  const raw = target.getAttribute("aria-describedby") || "";
  const tokens = raw.split(/\s+/).filter(Boolean);
  if (!tokens.includes(TIP_ID)) {
    tokens.push(TIP_ID);
    target.setAttribute("aria-describedby", tokens.join(" "));
  }
}

function detachDescribedBy(target: HTMLElement | null) {
  if (!target) return;
  const raw = target.getAttribute("aria-describedby");
  if (!raw) return;
  const tokens = raw
    .split(/\s+/)
    .filter((t) => Boolean(t) && t !== TIP_ID);
  if (tokens.length === 0) target.removeAttribute("aria-describedby");
  else target.setAttribute("aria-describedby", tokens.join(" "));
}

function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function positionTooltip(target: HTMLElement, tip: HTMLDivElement) {
  const rect = target.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  tip.style.left = "0px";
  tip.style.top = "0px";
  tip.hidden = false;
  const tipRect = tip.getBoundingClientRect();
  const tipW = tipRect.width || 140;
  const tipH = tipRect.height || 28;

  // Prefer below target; flip above if bottom clips viewport
  let top = rect.bottom + GAP;
  let placement: "bottom" | "top" = "bottom";
  if (top + tipH > vh - EDGE_PAD && rect.top - GAP - tipH >= EDGE_PAD) {
    top = rect.top - GAP - tipH;
    placement = "top";
  }

  let left = rect.left + rect.width / 2 - tipW / 2;

  // Avoid covering the live playhead line if visible in viewport
  const playhead = document.querySelector<HTMLElement>(".playhead, #playhead-global");
  if (playhead) {
    const ph = playhead.getBoundingClientRect();
    if (ph.width > 0 && ph.height > 0 && top < ph.bottom && top + tipH > ph.top) {
      if (left <= ph.right + 6 && left + tipW >= ph.left - 6) {
        const rightCandidate = ph.right + 10;
        const leftCandidate = ph.left - tipW - 10;
        if (rightCandidate + tipW <= vw - EDGE_PAD) left = rightCandidate;
        else if (leftCandidate >= EDGE_PAD) left = leftCandidate;
      }
    }
  }

  // Avoid overlapping the pointer cursor horizontally/vertically
  if (
    lastPointerX >= left - 6 &&
    lastPointerX <= left + tipW + 6 &&
    lastPointerY >= top - 6 &&
    lastPointerY <= top + tipH + 6
  ) {
    const altTop =
      placement === "bottom"
        ? rect.top - GAP - tipH
        : rect.bottom + GAP;
    if (altTop >= EDGE_PAD && altTop + tipH <= vh - EDGE_PAD) {
      top = altTop;
      placement = placement === "bottom" ? "top" : "bottom";
    }
  }

  // Clamp strictly within viewport
  left = Math.max(EDGE_PAD, Math.min(vw - tipW - EDGE_PAD, left));
  top = Math.max(EDGE_PAD, Math.min(vh - tipH - EDGE_PAD, top));

  tip.dataset.placement = placement;
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}

function showFor(target: HTMLElement) {
  if (!target.isConnected || !target.getClientRects().length) {
    dismissTooltip();
    return;
  }
  const text = target.getAttribute("data-tooltip")?.trim();
  if (!text) {
    dismissTooltip();
    return;
  }
  const shortcut = target.getAttribute("data-shortcut")?.trim();
  const tip = ensureTip();

  if (activeTarget && activeTarget !== target) {
    detachDescribedBy(activeTarget);
  }
  activeTarget = target;
  tip.innerHTML =
    `<span class="pr-tooltip-label">${escapeText(text)}</span>` +
    (shortcut ? `<kbd class="pr-tooltip-kbd">${escapeText(shortcut)}</kbd>` : "");
  attachDescribedBy(target);
  positionTooltip(target, tip);
}

export function dismissTooltip() {
  clearTimers();
  if (activeTarget) {
    detachDescribedBy(activeTarget);
    activeTarget = null;
  }
  if (tipEl) {
    tipEl.hidden = true;
  }
}

function scheduleShow(target: HTMLElement, delayMs: number) {
  clearTimers();
  showTimer = window.setTimeout(() => {
    showTimer = null;
    showFor(target);
  }, delayMs);
}

function scheduleHide() {
  if (showTimer !== null) {
    window.clearTimeout(showTimer);
    showTimer = null;
  }
  if (hideTimer !== null) window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => {
    hideTimer = null;
    dismissTooltip();
  }, HIDE_GRACE_MS);
}

function resolveTooltipTarget(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  const el = node.closest<HTMLElement>("[data-tooltip]");
  return el && el.getAttribute("data-tooltip")?.trim() ? el : null;
}

export function initTooltips() {
  if (initialized || typeof document === "undefined") return;
  initialized = true;

  // A redraw under a stationary mouse fires pointerover even though the user
  // has moved on to a different control with the keyboard.
  let hovered: HTMLElement | null = null;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    const target = resolveTooltipTarget(e.target);
    if (target === hovered) return;
    hovered = target;
    if (!target) return;
    if (activeTarget === target && tipEl && !tipEl.hidden) {
      clearTimers(); // Re-entering a visible control cancels its pending hide.
      return;
    }
    scheduleShow(target, SHOW_HOVER_MS);
  });

  document.addEventListener("pointerout", (e) => {
    const from = resolveTooltipTarget(e.target);
    if (!from || from !== hovered) return;
    const to = resolveTooltipTarget(e.relatedTarget);
    if (to === from) return;
    hovered = null;
    if (!activeTarget || activeTarget === from) scheduleHide();
  });

  document.addEventListener("focusin", (e) => {
    hovered = null;
    const target = resolveTooltipTarget(e.target);
    if (!target) {
      dismissTooltip();
      return;
    }
    scheduleShow(target, SHOW_FOCUS_MS);
  });

  document.addEventListener("focusout", (e) => {
    const from = resolveTooltipTarget(e.target);
    if (from) dismissTooltip();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") dismissTooltip();
  }, { capture: true });

  document.addEventListener("pointerdown", () => {
    dismissTooltip();
  }, { passive: true });

  // The focus event between pointerdown and click can queue another tip,
  // including on touch where there is no hover or pointerleave to hide it.
  document.addEventListener("click", dismissTooltip, { capture: true });

  document.addEventListener("scroll", () => {
    dismissTooltip();
  }, { capture: true, passive: true });

  window.addEventListener("blur", () => {
    dismissTooltip();
  });

  window.addEventListener("resize", () => {
    dismissTooltip();
  }, { passive: true });
}
