const getBaseClassroom = (label) => {
  if (!label) return "";
  let clean = label.trim();
  const parenIndex = clean.indexOf("(");
  if (parenIndex !== -1) {
    clean = clean.substring(0, parenIndex).trim();
  }
  const dashSpaceIndex = clean.indexOf(" - ");
  if (dashSpaceIndex !== -1) {
    clean = clean.substring(0, dashSpaceIndex).trim();
  }
  return clean;
};

const getNormalizedBaseClassroom = (label) => {
  const base = getBaseClassroom(label);
  return base.replace(/[\s-]+/g, "").toLowerCase();
};

console.log(getNormalizedBaseClassroom("9-D"));
console.log(getNormalizedBaseClassroom("9-D (Sayısal)"));
console.log(getNormalizedBaseClassroom("9-A, 9-B"));
