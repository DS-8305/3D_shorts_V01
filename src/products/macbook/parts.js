// A concept view of the two exterior assemblies, never an accumulated offset.
export function createParts(hinge, depth) {
  const origin=hinge.position.clone();
  const travel=depth*.38;
  return {
    travel,
    separate(amount) {
      hinge.position.copy(origin);
      hinge.position.y += amount*travel;
    },
  };
}
