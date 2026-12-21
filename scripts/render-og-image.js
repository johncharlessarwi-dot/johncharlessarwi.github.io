const path = require("node:path");
const sharp = require("sharp");

const input = path.join(process.cwd(), "assets", "og-image.svg");
const output = path.join(process.cwd(), "assets", "og-image.jpg");

sharp(input, { density: 144 })
  .resize(1200, 630, { fit: "cover" })
  .jpeg({ quality: 88, mozjpeg: true, progressive: true })
  .toFile(output)
  .then((info) => {
    if (info.width !== 1200 || info.height !== 630) {
      throw new Error("Open Graph image must be exactly 1200x630.");
    }
    process.stdout.write("Rendered assets/og-image.jpg (1200x630).\n");
  })
  .catch((error) => {
    process.stderr.write(error.message + "\n");
    process.exitCode = 1;
  });
