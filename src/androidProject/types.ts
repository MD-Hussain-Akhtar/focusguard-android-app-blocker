export type FileLanguage = 'kotlin' | 'xml' | 'gradle' | 'properties';

export type FileCategory =
  | 'Build & Manifest'
  | 'XML Resources'
  | 'Core Services & Security'
  | 'Data & Persistence'
  | 'Jetpack Compose UI';

export interface AndroidProjectFile {
  path: string;
  name: string;
  language: FileLanguage;
  category: FileCategory;
  summary: string;
  content: string;
}
