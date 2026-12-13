import fs from 'node:fs';
import path from 'node:path';

export function readLocaleDictionaries(localesDirectory: string): Record<string, unknown> {
  return Object.fromEntries(
    fs
      .readdirSync(localesDirectory)
      .filter((fileName) => fileName.endsWith('.json'))
      .map((fileName) => [
        path.basename(fileName, '.json'),
        JSON.parse(fs.readFileSync(path.join(localesDirectory, fileName), 'utf8')) as unknown,
      ]),
  );
}
