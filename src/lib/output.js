export function printJson(data) {
  process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
}

export function printHuman(lines) {
  process.stdout.write(`${lines.join("\n")}\n`);
}
