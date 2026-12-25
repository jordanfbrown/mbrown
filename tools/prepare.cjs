// Local pages cannot upload file:// images directly to WebGL. Pack one
// set of low-resolution wall textures per room. Inspection uses originals.
const fs = require("node:fs");
const vm = require("node:vm");
const sharp = require("sharp");
const projects = vm.runInNewContext(
  fs.readFileSync("collection.js", "utf8") + ";archive.series",
);
async function pack() {
  for (const project of projects) {
    const pics = [];
    for (const [i, work] of project.works.entries()) {
      const width = i < 5 ? 1000 : 720;
      const data = await sharp(work.file)
        .rotate()
        .resize(width, width, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: i < 5 ? 88 : 78 })
        .toBuffer();
      pics.push(data.toString("base64"));
    }
    fs.writeFileSync(
      "textures/" + project.id + ".js",
      `galleryTextures("${project.id}",${JSON.stringify(pics)})\n`,
    );
  }
}
pack();
