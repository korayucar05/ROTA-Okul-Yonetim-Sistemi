function cleanUndefined(obj) {
  if (obj === null || obj === undefined) {
    return null;
  }
  if (Array.isArray(obj)) {
    return obj.map(item => cleanUndefined(item)).filter(item => item !== undefined);
  }
  if (typeof obj === 'object') {
    const cleaned = {};
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (val !== undefined) {
        cleaned[key] = cleanUndefined(val);
      }
    }
    return cleaned;
  }
  return obj;
}

const item = {
  id: "cls_123",
  assignedCourses: [
    {
      courseName: "Math",
      groupName: undefined
    }
  ]
};

console.log(JSON.stringify(cleanUndefined(item), null, 2));
