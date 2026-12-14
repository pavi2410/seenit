export async function artworkColor(uri: string) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = uri;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 12;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(image, 0, 0, 12, 12);
  const { data } = ctx.getImageData(0, 0, 12, 12);
  const total = [0, 0, 0];
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const weight = Math.max(r, g, b) - Math.min(r, g, b);
    for (let c = 0; c < 3; c++) total[c] += weight * data[i + c];
    sum += weight;
  }
  if (sum) return total.map((value) => value / sum);
}
