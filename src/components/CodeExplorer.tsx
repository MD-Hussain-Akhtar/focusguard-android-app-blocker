import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FolderOpen,
  Search
} from 'lucide-react';
import {
  ANDROID_PROJECT_FILES,
  AndroidProjectFile,
  FileCategory,
  downloadAndroidStudioZip
} from '../androidProject';

const CATEGORY_ORDER: FileCategory[] = [
  'Build & Manifest',
  'XML Resources',
  'Data & Persistence',
  'Core Services & Security',
  'Jetpack Compose UI'
];

interface CodeExplorerProps {
  selectedPath: string;
  onSelectPath: (path: string) => void;
}

const KOTLIN_KEYWORDS = new Set([
  'package',
  'import',
  'class',
  'data',
  'object',
  'interface',
  'fun',
  'val',
  'var',
  'private',
  'public',
  'override',
  'companion',
  'return',
  'if',
  'else',
  'when',
  'for',
  'while',
  'in',
  'is',
  'as',
  'true',
  'false',
  'null',
  'this',
  'super',
  'lateinit',
  'const',
  'continue',
  'try',
  'catch',
  'plugins',
  'android',
  'dependencies',
  'implementation',
  'debugImplementation'
]);

function renderHighlightedLine(line: string, language: AndroidProjectFile['language']) {
  const trimmed = line.trimStart();
  if (
    trimmed.startsWith('//') ||
    trimmed.startsWith('/*') ||
    trimmed.startsWith('*') ||
    trimmed.startsWith('<!--') ||
    trimmed.startsWith('#')
  ) {
    return <span className="text-slate-500">{line}</span>;
  }

  if (language === 'xml') {
    const tokens = line.split(/(<\/?[\w:.-]+|\/?>|"[^"]*")/g);
    return tokens.map((token, idx) => {
      if (token.startsWith('<') || token === '>' || token === '/>') {
        return (
          <span key={idx} className="text-[#00F5D4]">
            {token}
          </span>
        );
      }
      if (token.startsWith('"') && token.endsWith('"')) {
        return (
          <span key={idx} className="text-amber-300">
            {token}
          </span>
        );
      }
      return (
        <span key={idx} className="text-slate-200">
          {token}
        </span>
      );
    });
  }

  const tokens = line.split(/("[^"]*"|@\w+|\b[A-Za-z_]\w*\b)/g);
  return tokens.map((token, idx) => {
    if (!token) return null;
    if (token.startsWith('"') && token.endsWith('"')) {
      return (
        <span key={idx} className="text-amber-300">
          {token}
        </span>
      );
    }
    if (token.startsWith('@')) {
      return (
        <span key={idx} className="text-[#00F5D4]">
          {token}
        </span>
      );
    }
    if (KOTLIN_KEYWORDS.has(token)) {
      return (
        <span key={idx} className="font-medium text-[#C084FC]">
          {token}
        </span>
      );
    }
    if (/^[A-Z][A-Za-z0-9_]*$/.test(token)) {
      return (
        <span key={idx} className="text-sky-300">
          {token}
        </span>
      );
    }
    return (
      <span key={idx} className="text-slate-200">
        {token}
      </span>
    );
  });
}

export const CodeExplorer: React.FC<CodeExplorerProps> = ({
  selectedPath,
  onSelectPath
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const selectedFile = useMemo(
    () =>
      ANDROID_PROJECT_FILES.find((f) => f.path === selectedPath) ??
      ANDROID_PROJECT_FILES[0],
    [selectedPath]
  );

  const filteredByCategory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CATEGORY_ORDER.map((category) => ({
      category,
      files: ANDROID_PROJECT_FILES.filter(
        (file) =>
          file.category === category &&
          (!q ||
            file.name.toLowerCase().includes(q) ||
            file.path.toLowerCase().includes(q) ||
            file.summary.toLowerCase().includes(q))
      )
    })).filter((group) => group.files.length > 0);
  }, [searchQuery]);

  const lines = useMemo(() => selectedFile.content.split('\n'), [selectedFile]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-800 bg-[#0F1524] lg:grid-cols-[296px_1fr]">
      {/* Left Sidebar: Project Tree */}
      <aside className="flex flex-col border-b border-slate-800 bg-[#0D1220] lg:h-[760px] lg:border-b-0 lg:border-r">
        <div className="border-b border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-2 font-medium text-slate-200">
              <FolderOpen className="h-4 w-4 text-[#00F5D4]" />
              FocusGuard
            </span>
            <span className="font-mono tabular-nums">
              {ANDROID_PROJECT_FILES.length} files
            </span>
          </div>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter Kotlin or XML files"
              className="h-9 w-full rounded-lg border border-slate-800 bg-[#0B0F19] pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-[#00F5D4]"
            />
          </div>
        </div>

        <div className="max-h-64 flex-1 overflow-y-auto p-3 lg:max-h-none">
          {filteredByCategory.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-slate-500">
              No matching files found.
            </p>
          ) : (
            <div className="space-y-4">
              {filteredByCategory.map((group) => (
                <div key={group.category}>
                  <p className="px-2 pb-1.5 text-[11px] font-semibold text-slate-400">
                    {group.category}
                  </p>
                  <div className="space-y-0.5">
                    {group.files.map((file) => {
                      const active = file.path === selectedFile.path;
                      return (
                        <button
                          key={file.path}
                          type="button"
                          onClick={() => onSelectPath(file.path)}
                          className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'bg-[#00F5D4]/12 font-semibold text-[#00F5D4]'
                              : 'text-slate-300 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <FileCode2
                            className={`h-3.5 w-3.5 shrink-0 ${
                              active ? 'text-[#00F5D4]' : 'text-slate-500'
                            }`}
                          />
                          <span className="truncate font-mono">{file.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Right Pane: Code Viewer */}
      <div className="flex min-w-0 flex-col lg:h-[760px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#111829] px-5 py-3.5">
          <div className="min-w-0">
            <p className="truncate font-mono text-xs font-semibold text-white">
              {selectedFile.path}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {selectedFile.summary}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden font-mono text-xs text-slate-500 tabular-nums sm:inline">
              {lines.length} lines
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-[#00F5D4]/50 hover:text-white whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#00F5D4]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy File
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void downloadAndroidStudioZip()}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-[#00F5D4] px-3 text-xs font-semibold text-[#041311] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export ZIP
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#0B0F19] p-4 font-mono text-[12.5px] leading-6">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, i) => (
                <tr key={i} className="hover:bg-white/[0.025]">
                  <td className="w-11 select-none pr-4 text-right align-top text-[11px] text-slate-600 tabular-nums">
                    {i + 1}
                  </td>
                  <td className="whitespace-pre text-slate-200">
                    {renderHighlightedLine(line, selectedFile.language)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
