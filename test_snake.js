const desksCount = 19;
const cols = 4;
const desks = [];
for (let i = 0; i < desksCount; i++) {
  desks.push({ id: i, r: Math.floor(i/cols), c: i%cols });
}
desks.sort((a, b) => {
  if (a.c !== b.c) return a.c - b.c;
  if (a.c % 2 === 0) return a.r - b.r;
  return b.r - a.r;
});
for(let i=0; i<desks.length; i++) {
  desks[i].seq = i;
}
desks.sort((a, b) => a.id - b.id);
console.log(desks.map(d => `id:${d.id} seq:${d.seq}`).join(' | '));
