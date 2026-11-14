import createLess from 'less/lib/less/index.js';

export type LessCompileResult =
  | { ok: true; css: string }
  | { ok: false; error: string; line?: number };

function encodeUtf8Base64(input: string): string {
  try {
    const bytes = new TextEncoder().encode(input);
    let binary = '';
    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }
    return btoa(binary);
  } catch {
    return '';
  }
}

const lessInstance = createLess({
  encodeBase64: encodeUtf8Base64,
  mimeLookup: () => 'text/css',
  charsetLookup: () => 'utf-8',
});

class OfflineFileManager extends lessInstance.AbstractFileManager {
  public override supports(): boolean {
    return true;
  }

  public override supportsSync(): boolean {
    return false;
  }

  public override async loadFile(filename: string): Promise<{ contents: string; filename: string }> {
    throw new Error(`离线模式不支持外部 @import: ${filename}`);
  }
}

class OfflinePluginLoader extends lessInstance.AbstractPluginLoader {
  public override async loadPlugin(filename: string): Promise<unknown> {
    throw new Error(`离线模式不支持 @plugin: ${filename}`);
  }
}

lessInstance.options = {};
lessInstance.FileManager = OfflineFileManager;
lessInstance.PluginLoader = OfflinePluginLoader;
lessInstance.environment.addFileManager(new OfflineFileManager());

export async function compileLess(source: string): Promise<LessCompileResult> {
  const trimmed = source.trim();
  if (!trimmed) {
    return { ok: true, css: '' };
  }

  try {
    const output = await lessInstance.render(trimmed, {
      javascriptEnabled: false,
      compress: false,
      filename: 'reweb-custom.less',
    });
    return { ok: true, css: output.css ?? '' };
  } catch (err) {
    const lessErr = err as { message?: string; line?: number };
    return {
      ok: false,
      error: lessErr?.message || 'Less 编译失败',
      line: typeof lessErr?.line === 'number' ? lessErr.line : undefined,
    };
  }
}
