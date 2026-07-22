// Canvas-based crop, following react-easy-crop's own documented pattern —
// the library only reports *which* pixel region was selected
// (croppedAreaPixels), it doesn't produce the cropped image itself.
export function getCroppedImageBlob(imageSrc, croppedAreaPixels, { type = "image/webp", quality = 0.92 } = {}) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    // Selected files are read via a local blob: URL (see avatar-crop-dialog.jsx)
    // rather than fetched over the network, so this never actually hits a
    // cross-origin image — set defensively regardless, since a tainted
    // canvas would throw on toBlob() either way.
    image.crossOrigin = "anonymous";
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        croppedAreaPixels.width,
        croppedAreaPixels.height
      );
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not process that image"))), type, quality);
    };
    image.onerror = () => reject(new Error("Could not load that image"));
    image.src = imageSrc;
  });
}
