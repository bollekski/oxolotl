export interface Work {
  readDebts(file: string): Promise<string[]>;
  fileOf(id: string): Promise<string>;
}
