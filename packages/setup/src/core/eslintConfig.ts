import { parse } from 'acorn';

import type { Program } from 'acorn';

export const FLAT_CONFIG_FILES = [
  'eslint.config.js',
  'eslint.config.mjs',
  'eslint.config.cjs',
  'eslint.config.ts',
  'eslint.config.mts',
  'eslint.config.cts',
];

const EDITABLE_CONFIG_FILES = ['eslint.config.js', 'eslint.config.mjs'];

interface IExtendEslintExportParams {
  entryText: string;
  entryName: string;
  configName: string;
  importLine: string;
  extraEntries: string[];
}

export function isEditableFlatConfig(fileName: string) {
  return EDITABLE_CONFIG_FILES.includes(fileName);
}

function parseModule(entryText: string, entryName: string): Program {
  try {
    return parse(entryText, { ecmaVersion: 'latest', sourceType: 'module' });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${entryName} could not be parsed as an ES module (${reason})`);
  }
}

function getTopLevelNames(program: Program) {
  const topLevelNames = new Set<string>();
  for (const statement of program.body) {
    if (statement.type === 'VariableDeclaration') {
      for (const declarator of statement.declarations) {
        if (declarator.id.type === 'Identifier') topLevelNames.add(declarator.id.name);
      }
    }
    if (statement.type === 'ImportDeclaration') {
      for (const specifier of statement.specifiers) topLevelNames.add(specifier.local.name);
    }
    if (
      (statement.type === 'FunctionDeclaration' || statement.type === 'ClassDeclaration') &&
      statement.id
    ) {
      topLevelNames.add(statement.id.name);
    }
  }
  return topLevelNames;
}

function getFreeName(topLevelNames: Set<string>, preferredName: string) {
  let candidateName = preferredName;
  for (let suffix = 2; topLevelNames.has(candidateName); suffix += 1) {
    candidateName = `${preferredName}${suffix}`;
  }
  return candidateName;
}

export function extendEslintExport({
  entryText,
  entryName,
  configName,
  importLine,
  extraEntries,
}: IExtendEslintExportParams) {
  const program = parseModule(entryText, entryName);
  const exportNode = program.body.find(
    (statement) => statement.type === 'ExportDefaultDeclaration',
  );
  if (!exportNode || exportNode.type !== 'ExportDefaultDeclaration') {
    throw new Error(`no "export default" in ${entryName}`);
  }
  const { declaration } = exportNode;
  if (declaration.type === 'FunctionDeclaration' || declaration.type === 'ClassDeclaration') {
    throw new Error(`${entryName} exports a function or class, not a config array`);
  }

  const freeName = getFreeName(getTopLevelNames(program), configName);
  const exportedConfig = entryText.slice(declaration.start, declaration.end);
  const exportedEntries = [`...[${freeName}].flat()`, ...extraEntries].join(',\n  ');
  const replacement = `const ${freeName} = ${exportedConfig};\n\nexport default [\n  ${exportedEntries},\n];`;
  const head = entryText.slice(0, exportNode.start);
  const tail = entryText.slice(exportNode.end);
  const body = `${head}${replacement}${tail}`;
  return importLine ? `${importLine}\n${body}` : body;
}
