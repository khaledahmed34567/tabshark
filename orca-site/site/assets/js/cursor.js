/* Orca cursor: a sharp ink arrow with an amber tip, a blue one over anything
   clickable, and a soft amber ring that trails the pointer on precise, still
   desktops only. Touch devices and reduced-motion keep the system cursor. */
(() => {
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!fine) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const dot = document.createElement("div");
  dot.id = "orca-cursor-ring";
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);

  let x = -100, y = -100, cx = -100, cy = -100, live = false;
  const show = () => { dot.style.opacity = "1"; };
  const hide = () => { dot.style.opacity = "0"; };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    x = e.clientX; y = e.clientY;
    if (!live) { live = true; cx = x; cy = y; show(); }
  }, { passive: true });
  addEventListener("pointerleave", hide);
  addEventListener("blur", hide);

  const tick = () => {
    cx += (x - cx) * 0.22;
    cy += (y - cy) * 0.22;
    dot.style.transform = `translate3d(${cx - 9}px, ${cy - 9}px, 0)`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
