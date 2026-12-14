import { Image } from "expo-image";

// The first colour of a BlurHash is the image's average RGB value.
export async function artworkColor(uri: string) {
  const hash = await Image.generateBlurhashAsync(uri, [2, 2]);
  if (!hash || hash.length < 6) return;
  const alphabet =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~";
  let rgb = 0;
  for (const digit of hash.slice(2, 6)) rgb = 83 * rgb + alphabet.indexOf(digit);
  return [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
}
