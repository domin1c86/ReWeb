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

  export interface LessInstance {
    version: number[];
    AbstractFileManager: AbstractFileManagerClass;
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
