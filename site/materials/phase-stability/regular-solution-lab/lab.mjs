import { equilibrate, homogeneousEnergy, phaseBounds } from "./model.mjs";

const svgNamespace = "http://www.w3.org/2000/svg";
const element = id => document.getElementById(id);
const xPixel = x => 80 + 493 * x;
const yPixel = g => 19 + (100 - g) * 211 / 2900;
const xy = (x, g) => [xPixel(x), yPixel(g)];
const line = (x1, y1, x2, y2) => `M${x1} ${y1}L${x2} ${y2}`;
const stabilityText = {
  stable: "穩定",
  metastable: "亞穩，需先成核",
  unstable: "不穩定，位於旋節內",
  spinodal: "位於旋節界線",
};

function makeSvg(name, attributes, label) {
  const node = document.createElementNS(svgNamespace, name);
  for (const [key,value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (label) node.textContent = label;
  element("axes").append(node);
}

for (const g of [-2500, -1500, -500, 0]) {
  const y = yPixel(g);
  makeSvg("path", {d: line(80,y,573,y), stroke:"#c8d4ca","stroke-width":2});
  makeSvg("text", {x:69,y:y+5,fill:"#435b52","text-anchor":"end", "font-size":20}, String(g));
}
for (const x of [0, .25, .50, .75, 1]) {
  makeSvg("text", {x:xPixel(x),y:251,fill:"#435b52","text-anchor":"middle", "font-size":20}, x.toFixed(2));
}
makeSvg("text", {x:82,y:15,fill:"#435b52","font-size":18},"ΔGmix (J/mol)");
makeSvg("text", {x:573,y:269,fill:"#435b52","text-anchor":"end","font-size":18},"B mole fraction, x");

function setCircle(el, x, g) {
  const [cx,cy] = xy(x,g);
  el.setAttribute("cx",cx);
  el.setAttribute("cy",cy);
}

function update() {
  const temperature = Number(document.querySelector('[name="temperature"]:checked').value);
  const x = Number(element("composition").value);
  const bounds = phaseBounds(temperature);
  const result = equilibrate(x,temperature,bounds);
  element("phase-caption").textContent = bounds
    ? "橘點為均相，橫線為共存，豎虛線標旋節。"
    : "橘點為均相，這時沒有兩相共存線。";
  element("x-value").textContent = x.toFixed(2);
  element("phase-initial").textContent = stabilityText[result.homogeneousStability];
  const points = Array.from({length:201}, (_,i) => {
    const v = i / 200;
    return xy(v,homogeneousEnergy(v,temperature)).join(" ");
  });
  element("energy").setAttribute("d", "M"+points.join("L"));
  if (bounds) {
    const start = xy(bounds.alpha,homogeneousEnergy(bounds.alpha,temperature));
    const end = xy(bounds.beta,homogeneousEnergy(bounds.beta,temperature));
    element("tangent").setAttribute("d",line(...start,...end));
    element("spinodal").setAttribute("d",[bounds.spinodalLeft,bounds.spinodalRight]
      .map(x=>line(xPixel(x),yPixel(100),xPixel(x),yPixel(-2800))).join(" "));
    setCircle(element("tie-left"),bounds.alpha,homogeneousEnergy(bounds.alpha,temperature));
    setCircle(element("tie-right"),bounds.beta,homogeneousEnergy(bounds.beta,temperature));
    for (const id of ["tie-left","tie-right"]) element(id).removeAttribute("visibility");
    element("phase-boundaries").textContent = `${temperature} K。共存組成 ${bounds.alpha.toFixed(5)}、${bounds.beta.toFixed(5)}，旋節位置 ${bounds.spinodalLeft.toFixed(5)}、${bounds.spinodalRight.toFixed(5)}。`;
  } else {
    element("tangent").removeAttribute("d");
    element("spinodal").removeAttribute("d");
    for (const id of ["tie-left","tie-right"]) element(id).setAttribute("visibility","hidden");
    element("phase-boundaries").textContent = `${temperature} K。模型全組成範圍為單相，這個溫度沒有共存或旋節端點。`;
  }
  setCircle(element("uniform-point"),x,result.homogeneous);
  const equilibriumPoint = element("equilibrium-point");
  if (result.state === "two") {
    setCircle(equilibriumPoint,x,result.equilibrium);
    equilibriumPoint.removeAttribute("visibility");
    element("energy-drop").setAttribute("d",line(...xy(x,result.homogeneous),...xy(x,result.equilibrium)));
    element("phase-equilibrium").textContent = `兩相，α ${(100 * result.fractionAlpha).toFixed(2)}%，β ${(100 * result.fractionBeta).toFixed(2)}%`;
  } else {
    equilibriumPoint.setAttribute("visibility","hidden");
    element("energy-drop").removeAttribute("d");
    element("phase-equilibrium").textContent = "單相";
  }
  element("plot-desc").textContent = `${temperature} K。橘點是固定整體組成 ${x.toFixed(2)} 的均相混合自由能。起始均相${element("phase-initial").textContent}。平衡為${element("phase-equilibrium").textContent}。`;
}
element("composition").addEventListener("input",update);
document.querySelectorAll('[name="temperature"]').forEach(control=>control.addEventListener("change",update));
update();
element("static-phase-plot").hidden = true;
element("phase-experiment").hidden = false;
