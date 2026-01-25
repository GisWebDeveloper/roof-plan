import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';
import { TemplateConfig, TemplateSide } from '../project-templates/template-config.interface';
import { CreateProjectPayload, CreateProjectItemRequest } from '../../../services/project.service';

export type ProjectCreateType = 'template' | 'side';

@Component({
  selector: 'app-project-create-modal',
  standalone: true,
  imports: [FormsModule, TranslateModule],
  templateUrl: './project-create-modal.component.html',
  styleUrls: ['./project-create-modal.component.css']
})
export class ProjectCreateModalComponent implements OnInit {
  @Input() isOpen = false;
  @Output() isOpenChange = new EventEmitter<boolean>();
  @Output() createProject = new EventEmitter<CreateProjectPayload>();

  currentStep = 1;
  projectName = '';
  projectType: ProjectCreateType | '' = '';
  selectedTemplate: string | null = null;
  submitted = false;

  templates: string[] = ['template-1', 'template-2', 'template-3', 'template-4', 'template-5', 'template-6', 'template-7', 'template-8', 'template-9', 'template-10', 'template-11', 'template-12'];

  templateConfig: TemplateConfig | null = null;
  templateConfigLoading = false;
  sideLengths: Record<string, number> = {};

  constructor(
    private translate: TranslateService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    // Watch for template selection changes
  }

  close(): void {
    this.isOpen = false;
    this.isOpenChange.emit(false);
    this.reset();
  }

  reset(): void {
    this.currentStep = 1;
    this.projectName = '';
    this.projectType = '';
    this.selectedTemplate = null;
    this.submitted = false;
    this.templateConfig = null;
    this.sideLengths = {};
    this.templateConfigLoading = false;
  }

  canProceedStep1(): boolean {
    return !!this.projectName.trim() && !!this.projectType;
  }

  nextStep(): void {
    this.submitted = true;
    if (this.currentStep === 1) {
      if (!this.canProceedStep1()) {
        return;
      }
      this.currentStep = 2;
    } else if (this.currentStep === 2 && this.projectType === 'template') {
      if (!this.selectedTemplate) {
        return;
      }
      this.loadTemplateConfig();
      this.currentStep = 3;
    }
  }

  prevStep(): void {
    if (this.currentStep === 3) {
      this.currentStep = 2;
    } else if (this.currentStep === 2) {
      this.currentStep = 1;
    }
  }

  selectTemplate(template: string): void {
    this.selectedTemplate = template;
  }

  loadTemplateConfig(): void {
    if (!this.selectedTemplate) return;

    this.templateConfigLoading = true;
    const configPath = `assets/templates/${this.selectedTemplate}/config.json`;
    
    this.http.get<TemplateConfig>(configPath).subscribe({
      next: (config) => {
        this.templateConfig = config;
        this.initializeSideLengths();
        this.templateConfigLoading = false;
      },
      error: (error) => {
        console.error('Error loading template config:', error);
        this.templateConfig = null;
        this.templateConfigLoading = false;
      }
    });
  }

  initializeSideLengths(): void {
    if (!this.templateConfig) return;

    this.sideLengths = {};
    
    // New structure: sides directly in config
    if (this.templateConfig.sides && this.templateConfig.sides.length > 0) {
      this.templateConfig.sides.forEach(side => {
        this.sideLengths[side.id] = side.length;
      });
    }
    
    // Old structure: sections with sides (backward compatibility)
    if (this.templateConfig.sections && this.templateConfig.sections.length > 0) {
      this.templateConfig.sections.forEach(section => {
        section.sides.forEach(side => {
          this.sideLengths[side.id] = side.length;
        });
      });
    }
  }

  getUniqueSides(sides: TemplateSide[]): TemplateSide[] {
    if (!this.templateConfig) return sides;

    // Filter to show only editable sides (not duplicates from shared/equal groups)
    const editableSides: TemplateSide[] = [];
    const processedIds = new Set<string>();

    sides.forEach(side => {
      // Skip if this side is a duplicate (has sharedSideId pointing to another side)
      if (side.sharedSideId && side.id !== side.sharedSideId) {
        return;
      }

      // Check if this side is part of an equalSides group
      let isInEqualGroup = false;
      let equalGroupFirstId: string | null = null;

      const config = this.templateConfig;
      if (config && config.equalSides) {
        for (const equalGroup of config.equalSides) {
          if (equalGroup.sideIds.includes(side.id)) {
            isInEqualGroup = true;
            equalGroupFirstId = equalGroup.sideIds[0];
            break;
          }
        }
      }

      // If in equal group, only show the first side
      if (isInEqualGroup && equalGroupFirstId) {
        if (side.id === equalGroupFirstId && !processedIds.has(side.id)) {
          editableSides.push(side);
          processedIds.add(side.id);
        }
      } else if (!processedIds.has(side.id)) {
        editableSides.push(side);
        processedIds.add(side.id);
      }
    });

    return editableSides;
  }

  getSideLength(sideId: string): number {
    return this.sideLengths[sideId] ?? 0;
  }

  /** Updates side length from form (ngModelChange). Always persists value, including 0. */
  public onSideLengthChange(sideId: string, value: number | string | null | undefined): void {
    if (!this.templateConfig) return;

    const parsed = typeof value === 'number' && !Number.isNaN(value)
      ? value
      : (typeof value === 'string' ? parseFloat(value) : NaN);
    const newLength = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;

    this.sideLengths[sideId] = newLength;

    if (this.templateConfig.sections && this.templateConfig.sections.length > 0) {
      this.templateConfig.sections.forEach(section => {
        section.sides.forEach(side => {
          if (side.sharedSideId === sideId || (side.id === sideId && side.sharedSideId)) {
            this.sideLengths[side.sharedSideId || side.id] = newLength;
          }
        });
      });
      if (this.templateConfig.equalSides) {
        this.templateConfig.equalSides.forEach(equalGroup => {
          if (equalGroup.sideIds.includes(sideId)) {
            equalGroup.sideIds.forEach(id => {
              this.sideLengths[id] = newLength;
            });
          }
        });
      }
    }
  }

  isSideDisabled(side: TemplateSide): boolean {
    if (!this.templateConfig) return false;

    // Disable if this is a shared side that's not the primary one
    if (side.sharedSideId && side.id !== side.sharedSideId) {
      return true;
    }

    return false;
  }

  canCreate(): boolean {
    if (this.projectType === 'template') {
      const hasKeys = Object.keys(this.sideLengths).length > 0;
      const hasPositiveLength = Object.values(this.sideLengths).some(v => (v ?? 0) > 0);
      return !!this.selectedTemplate && hasKeys && hasPositiveLength;
    }
    return true; // For 'side' type, no template selection needed
  }

  create(): void {
    if (!this.canCreate()) {
      return;
    }

    const data: CreateProjectPayload = {
      name: this.projectName.trim(),
      type: this.projectType as ProjectCreateType
    };

    if (this.projectType === 'template' && this.selectedTemplate && this.templateConfig) {
      data.template = this.selectedTemplate;
      data.sideLengths = { ...this.sideLengths };

      if (this.selectedTemplate === 'template-1') {
        data.items = this.buildTemplate1Items(this.sideLengths);
      } else if (this.selectedTemplate === 'template-2') {
        data.items = this.buildTemplate2Items(this.sideLengths);
      } else {
        const cfg = this.templateConfig;
        let itemsToUse: { name: string; geom: any }[] | undefined;
        if (cfg.items && cfg.items.length > 0) {
          itemsToUse = cfg.items;
        } else if (cfg.geom) {
          itemsToUse = [{ name: cfg.name || 'Plan', geom: cfg.geom }];
        }
        if (itemsToUse && itemsToUse.length > 0) {
          data.items = this.calculateItemsWithCoordinates(itemsToUse, this.sideLengths);
        }
      }
    }

    this.createProject.emit(data);
    this.close();
  }

  /**
   * Build two items for template-1 from form values: L (common), A (Скат A), B (Скат B).
   * Shared coords: Скат A y 0..A (top), Скат B y A..(A+B) (bottom), ridge at y=A.
   * Output: [{ name: "Скат A", geom }, { name: "Скат B", geom }].
   */
  buildTemplate1Items(sideLengths: Record<string, number>): CreateProjectItemRequest[] {
    const L = sideLengths['side-l'] ?? 0;
    const A = sideLengths['side-a'] ?? 0;
    const B = sideLengths['side-b'] ?? 0;

    const slopeA: CreateProjectItemRequest = {
      name: 'Скат A',
      data: JSON.stringify({
        type: 'GeometryCollection',
        geometries: [
          { type: 'LineString', coordinates: [[0, 0], [L, 0]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[L, A], [0, A]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[0, 0], [0, A]], properties: { side: 'side-a', name: 'A', length: A } },
          { type: 'LineString', coordinates: [[L, 0], [L, A]], properties: { side: 'side-a', name: 'A', length: A } }
        ]
      })
    };

    const slopeB: CreateProjectItemRequest = {
      name: 'Скат B',
      data: JSON.stringify({
        type: 'GeometryCollection',
        geometries: [
          { type: 'LineString', coordinates: [[0, A], [L, A]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[L, A + B], [0, A + B]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[0, A], [0, A + B]], properties: { side: 'side-b', name: 'B', length: B } },
          { type: 'LineString', coordinates: [[L, A], [L, A + B]], properties: { side: 'side-b', name: 'B', length: B } }
        ]
      })
    };

    return [slopeA, slopeB];
  }

  /**
   * Build four items for template-2 from form values: L (common), A, B, C, D (section heights).
   * Sections: Скат A y 0..A, Скат B y A..(A+B), Скат C y (A+B)..(A+B+C), Скат D y (A+B+C)..(A+B+C+D).
   * Output: [{ name: "Скат A", geom }, … "Скат D" ].
   */
  buildTemplate2Items(sideLengths: Record<string, number>): CreateProjectItemRequest[] {
    const L = sideLengths['side-l'] ?? 0;
    const A = sideLengths['side-a'] ?? 0;
    const B = sideLengths['side-b'] ?? 0;
    const C = sideLengths['side-c'] ?? 0;
    const D = sideLengths['side-d'] ?? 0;

    const slopeA: CreateProjectItemRequest = {
      name: 'Скат A',
      data: JSON.stringify({
        type: 'GeometryCollection',
        geometries: [
          { type: 'LineString', coordinates: [[0, 0], [L, 0]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[L, A], [0, A]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[0, 0], [0, A]], properties: { side: 'side-a', name: 'A', length: A } },
          { type: 'LineString', coordinates: [[L, 0], [L, A]], properties: { side: 'side-a', name: 'A', length: A } }
        ]
      })
    };

    const y1 = A;
    const y2 = A + B;
    const slopeB: CreateProjectItemRequest = {
      name: 'Скат B',
      data: JSON.stringify({
        type: 'GeometryCollection',
        geometries: [
          { type: 'LineString', coordinates: [[0, y1], [L, y1]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[L, y2], [0, y2]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[0, y1], [0, y2]], properties: { side: 'side-b', name: 'B', length: B } },
          { type: 'LineString', coordinates: [[L, y1], [L, y2]], properties: { side: 'side-b', name: 'B', length: B } }
        ]
      })
    };

    const y3 = A + B + C;
    const slopeC: CreateProjectItemRequest = {
      name: 'Скат C',
      data: JSON.stringify({
        type: 'GeometryCollection',
        geometries: [
          { type: 'LineString', coordinates: [[0, y2], [L, y2]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[L, y3], [0, y3]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[0, y2], [0, y3]], properties: { side: 'side-c', name: 'C', length: C } },
          { type: 'LineString', coordinates: [[L, y2], [L, y3]], properties: { side: 'side-c', name: 'C', length: C } }
        ]
      })
    };

    const y4 = A + B + C + D;
    const slopeD: CreateProjectItemRequest = {
      name: 'Скат D',
      data: JSON.stringify({
        type: 'GeometryCollection',
        geometries: [
          { type: 'LineString', coordinates: [[0, y3], [L, y3]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[L, y4], [0, y4]], properties: { side: 'side-l', name: 'L', length: L } },
          { type: 'LineString', coordinates: [[0, y3], [0, y4]], properties: { side: 'side-d', name: 'D', length: D } },
          { type: 'LineString', coordinates: [[L, y3], [L, y4]], properties: { side: 'side-d', name: 'D', length: D } }
        ]
      })
    };

    return [slopeA, slopeB, slopeC, slopeD];
  }

  calculateItemsWithCoordinates(items: { name: string; geom: any }[], sideLengths: Record<string, number>): CreateProjectItemRequest[] {
    return items.map(item => {
      const calculatedGeom = this.scaleGeometry(item.geom, sideLengths);
      return {
        name: item.name,
        data: JSON.stringify(calculatedGeom)
      };
    });
  }

  scaleGeometry(geom: any, sideLengths: Record<string, number>): any {
    if (!geom || !geom.geometries) return geom;

    // Get default lengths from config to calculate scale factors
    const defaultLengths: Record<string, number> = {};
    if (this.templateConfig?.sides) {
      this.templateConfig.sides.forEach(side => {
        defaultLengths[side.id] = side.length;
      });
    }

    // Calculate scale factors for each side
    const scaleFactors: Record<string, number> = {};
    Object.keys(sideLengths).forEach(sideId => {
      const defaultLength = defaultLengths[sideId] || 1;
      scaleFactors[sideId] = sideLengths[sideId] / defaultLength;
    });

    // Scale coordinates based on side lengths
    const scaledGeometries = geom.geometries.map((geo: any) => {
      if (geo.type === 'LineString' && geo.coordinates) {
        const scaledCoords = geo.coordinates.map((coord: number[]) => {
          const sideId = geo.properties?.name?.toLowerCase() || geo.properties?.group?.toLowerCase();
          const scaleX = scaleFactors['side-l'] || scaleFactors['l'] || scaleFactors[sideId] || 1;
          const scaleY = scaleFactors['side-a'] || scaleFactors['side-b'] || scaleFactors['a'] || scaleFactors['b'] || scaleFactors[sideId] || 1;
          return [coord[0] * scaleX, coord[1] * scaleY];
        });
        return {
          ...geo,
          coordinates: scaledCoords,
          properties: {
            ...geo.properties,
            length: geo.properties?.length ? geo.properties.length * (scaleFactors[geo.properties.name?.toLowerCase()] || 1) : undefined
          }
        };
      }
      return geo;
    });

    return {
      ...geom,
      geometries: scaledGeometries
    };
  }

  getTemplateImagePath(template: string): string {
    return `assets/templates/${template}/template.svg`;
  }

  getTemplateDetailedImagePath(template: string): string {
    return `assets/templates/${template}/template-detailed.svg`;
  }

  onInputFocus(event: Event, color?: string): void {
    const target = event.target as HTMLInputElement;
    if (target) {
      target.style.boxShadow = '0 0 0 2px ' + (color ? color + '60' : '#3b82f660');
    }
  }

  onInputBlur(event: Event, color?: string): void {
    const target = event.target as HTMLInputElement;
    if (target) {
      target.style.boxShadow = '0 0 0 2px ' + (color ? color + '40' : '#3b82f640');
    }
  }
}
