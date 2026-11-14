declare module 'less/lib/less/index.js' {
  export interface LessRenderOptions {
    javascriptEnabled?: boolean;
    compress?: boolean;
    filename?: string;
  }

  export interface LessRenderOutput {
    css: string;
    map?: string;
    imports: string[];
  }

  export interface LessError {
    message: string;
    line?: number;
    column?: number;
    type?: string;
  }

  export interface AbstractFileManagerClass {
    new (): {
      supports(
        filename: string,
        currentDirectory: string,
        options: unknown,
        environment: unknown
      ): boolean;
      supportsSync(): boolean;
      loadFile(
        filename: string,
        currentDirectory: string,
        options: unknown,
        environment: unknown
      ): Promise<{ contents: string; filename: string }>;
    };
  }

  export interface AbstractPluginLoaderClass {
    new (): {
      loadPlugin?(
        filename: string,
        basePath: string,
        context: unknown,
        environment: unknown,
        fileManager: unknown
      ): Promise<unknown>;
    };
  }

  export interface LessInstance {
    version: number[];
    options?: Record<string, unknown>;
    FileManager?: AbstractFileManagerClass;
    PluginLoader?: AbstractPluginLoaderClass;
    AbstractFileManager: AbstractFileManagerClass;
    AbstractPluginLoader: AbstractPluginLoaderClass;
    environment: {
      addFileManager(fm: unknown): void;
    };
    render(
      input: string,
      options?: LessRenderOptions
    ): Promise<LessRenderOutput>;
  }

  export default function createLess(
    environment?: {
      encodeBase64?: (str: string) => string;
      mimeLookup?: (filename: string) => string;
      charsetLookup?: (mime: string) => string;
    },
    fileManagers?: unknown[],
    version?: string
  ): LessInstance;
}
