import { silk, type SilkFrame } from "./silkRenderer";

// One worker per canvas size, with a persistent fabric profile and grain.
let render: ReturnType<typeof silk> | undefined;
self.onmessage = ({ data }: MessageEvent<SilkFrame>) => {
  const { img } = data;
  render ??= silk(img.width, img.height);
  render(data);
  self.postMessage(img, { transfer: [img.data.buffer] });
};
