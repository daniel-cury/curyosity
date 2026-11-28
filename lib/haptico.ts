/**
 * Um "tique" tátil curtinho (como a roda de um seletor de data).
 *
 * - Android (Chrome, Firefox): navigator.vibrate.
 * - iPhone (Safari, iOS 18+): o Safari não tem vibrate, mas toca o háptico do
 *   sistema quando um interruptor <input type="checkbox" switch> muda de
 *   estado. Um interruptor invisível é alternado pelo seu <label>.
 * - Resto (desktop, iOS antigo): não faz nada.
 */
let rotulo: HTMLLabelElement | null = null;

function interruptor() {
  if (rotulo?.isConnected) return rotulo;
  const id = "curyosity-haptico";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.id = id;
  input.setAttribute("switch", "");
  input.tabIndex = -1;
  rotulo = document.createElement("label");
  rotulo.htmlFor = id;
  rotulo.setAttribute("aria-hidden", "true");
  rotulo.append(input);
  // Invisível, mas não display:none (senão o Safari não toca o háptico).
  rotulo.style.cssText =
    "position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;";
  document.body.append(rotulo);
  return rotulo;
}

export function tique(ms = 8) {
  if (typeof navigator === "undefined") return;
  if (typeof navigator.vibrate === "function") {
    navigator.vibrate(ms);
    return;
  }
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.maxTouchPoints > 1) {
    interruptor().click();
  }
}
