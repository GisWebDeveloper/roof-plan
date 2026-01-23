export interface TemplateSide {
  id: string;
  name: string;
  length: number;
  color?: string;
  type?: 'horizontal' | 'vertical';
  position?: 'top' | 'bottom' | 'left' | 'right';
  sharedWith?: string;
  sharedSideId?: string;
}

export interface TemplateSection {
  id: string;
  name: string;
  type: string;
  sides: TemplateSide[];
}

export interface SharedSide {
  sideIds: string[];
  name: string;
  length: number;
}

export interface EqualSides {
  sideIds: string[];
  name: string;
  length: number;
}

export interface DefaultDimensions {
  width: number;
  height: number;
  [key: string]: number;
}

export interface TemplateItem {
  sides: string[];
  name: string;
  geom: any;
}

export interface TemplateConfig {
  templateId: string;
  name: string;
  description: string;
  sides?: TemplateSide[]; // New simplified structure
  sections?: TemplateSection[]; // Old structure for backward compatibility
  items?: TemplateItem[]; // Items for template
  sharedSides?: SharedSide[];
  equalSides?: EqualSides[];
  defaultDimensions?: DefaultDimensions;
  geom?: any; // Geometry data
  full_geom?: any; // Full geometry
}
