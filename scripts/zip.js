// A small zip writer, so the portal build needs no other package.
const fs = require('fs');
const zlib = require('zlib');

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data) {
  let c = 0xffffffff;
  for (const byte of data) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Writes a zip. Each entry is `{ name, data }`, and `name` uses forward slashes. */
function writeZip(target, entries) {
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const files = [];
  const directory = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const path = Buffer.from(name, 'utf8');
    const packed = zlib.deflateRawSync(data, { level: 9 });
    // Sounds and pictures are compressed already: then they are stored as they are.
    const deflate = packed.length < data.length;
    const body = deflate ? packed : data;

    // The fields shared by the header of a file and by its line in the directory.
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0);
    common.writeUInt16LE(0x0800, 2);
    common.writeUInt16LE(deflate ? 8 : 0, 4);
    common.writeUInt16LE(time, 6);
    common.writeUInt16LE(date, 8);
    common.writeUInt32LE(crc32(data), 10);
    common.writeUInt32LE(body.length, 14);
    common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(path.length, 22);

    const local = Buffer.alloc(4);
    local.writeUInt32LE(0x04034b50, 0);
    files.push(local, common, path, body);

    const start = Buffer.alloc(6);
    start.writeUInt32LE(0x02014b50, 0);
    start.writeUInt16LE(20, 4);
    const end = Buffer.alloc(14);
    end.writeUInt32LE(offset, 10);
    directory.push(start, common, end, path);
    offset += 30 + path.length + body.length;
  }

  const size = directory.reduce((sum, part) => sum + part.length, 0);
  const tail = Buffer.alloc(22);
  tail.writeUInt32LE(0x06054b50, 0);
  tail.writeUInt16LE(entries.length, 8);
  tail.writeUInt16LE(entries.length, 10);
  tail.writeUInt32LE(size, 12);
  tail.writeUInt32LE(offset, 16);
  fs.writeFileSync(target, Buffer.concat([...files, ...directory, tail]));
}

module.exports = { writeZip };
