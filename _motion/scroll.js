import Lenis from "lenis";
import "lenis/dist/lenis.css";

/* Lenis, with a frame loop that stops as soon as the page stops moving */
export function smoothScroll() {
  const lenis = new Lenis({ autoRaf: false, lerp: 0.115, anchors: true, stopInertiaOnNavigate: true });
  let raf = 0, quiet = 0;
  const tick = (t) => {
    lenis.raf(t);
    quiet = lenis.isScrolling ? 0 : quiet + 1;
    raf = quiet < 12 ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    quiet = 0;
    if (raf) return;
    lenis.time = 0; // the first frame after a rest must not count the rest as elapsed time
    raf = requestAnimationFrame(tick);
  };
  lenis.on("virtual-scroll", wake);
  addEventListener("click", wake, { capture: true, passive: true }); // anchor links
  addEventListener("popstate", () => lenis.reset());
  return lenis;
}
