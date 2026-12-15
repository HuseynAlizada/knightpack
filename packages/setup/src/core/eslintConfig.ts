const EXPORT_DEFAULT = 'export default ';

interface IExtendEslintExportParams {
  entryText: string;
  entryName: string;
  configName: string;
  importLine: string;
  extraEntries: string[];
}

export function extendEslintExport({
  entryText,
  entryName,
  configName,
  importLine,
  extraEntries,
}: IExtendEslintExportParams) {
  const exportIndex = entryText.lastIndexOf(EXPORT_DEFAULT);
  if (exportIndex === -1) throw new Error(`no "export default" in ${entryName}`);
  const exportedConfig = entryText
    .slice(exportIndex + EXPORT_DEFAULT.length)
    .trim()
    .replace(/;$/, '');
  const head = importLine
    ? `${importLine}\n${entryText.slice(0, exportIndex)}`
    : entryText.slice(0, exportIndex);
  const exportedEntries = [`...[${configName}].flat()`, ...extraEntries].join(',\n  ');
  return `${head}const ${configName} = ${exportedConfig};\n\nexport default [\n  ${exportedEntries},\n];\n`;
}
