export const dimensions=Object.freeze({height:35,thickness:4,pitch:24,length:8});
export function finGeometry(fins){
    if(!Number.isInteger(fins)||fins<1||fins>16)throw new RangeError("Expected 1–16 fins");
    const {height,thickness,pitch}=dimensions;
    const perFin=2*height+thickness;
    return {fins,...dimensions,perFin,effectiveWidth:fins*perFin,span:(fins-1)*pitch+thickness};
}
