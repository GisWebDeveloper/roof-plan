import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';
import { TemplateConfig, TemplateSide } from './project-templates/template-config.interface';
import { CreateProjectPayload, CreateProjectItemRequest } from '../../services/project.service';

export type ProjectCreateType = 'template' | 'side';

@Component({
  selector: 'app-project-create-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule],
  template: `
    <div *ngIf="isOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50" (click)="close()">
      <div class="bg-white w-full max-w-2xl max-h-[90vh] overflow-auto border border-slate-400" (click)="$event.stopPropagation()">
        <div class="border-b border-slate-300 px-6 py-4 flex items-center justify-between">
          <h2 class="text-xl font-semibold text-slate-900">{{ 'projects.createModal.title' | translate }}</h2>
          <button (click)="close()" class="text-slate-500 hover:text-slate-700 text-2xl">&times;</button>
        </div>

        <div class="px-6 py-4">
          <!-- Step Indicator -->
          <div class="mb-6 flex items-center gap-2">
            <div class="flex items-center">
              <div class="w-8 h-8 flex items-center justify-center border-2 border-slate-400 bg-white text-sm font-semibold" [class.bg-slate-900]="currentStep >= 1" [class.text-white]="currentStep >= 1" [class.border-slate-900]="currentStep >= 1">1</div>
              <div class="text-sm text-slate-600 ml-2">{{ 'projects.createModal.step1' | translate }}</div>
            </div>
            <div class="flex-1 h-px bg-slate-300"></div>
            <div class="flex items-center" *ngIf="projectType === 'template'">
              <div class="w-8 h-8 flex items-center justify-center border-2 border-slate-400 bg-white text-sm font-semibold" [class.bg-slate-900]="currentStep >= 2" [class.text-white]="currentStep >= 2" [class.border-slate-900]="currentStep >= 2">2</div>
              <div class="text-sm text-slate-600 ml-2">{{ 'projects.createModal.step2' | translate }}</div>
            </div>
            <div class="flex items-center" *ngIf="projectType === 'template'">
              <div class="flex-1 h-px bg-slate-300"></div>
              <div class="flex items-center">
                <div class="w-8 h-8 flex items-center justify-center border-2 border-slate-400 bg-white text-sm font-semibold" [class.bg-slate-900]="currentStep >= 3" [class.text-white]="currentStep >= 3" [class.border-slate-900]="currentStep >= 3">3</div>
                <div class="text-sm text-slate-600 ml-2">{{ 'projects.createModal.step3' | translate }}</div>
              </div>
            </div>
          </div>

          <!-- Step 1: Name and Type -->
          <div *ngIf="currentStep === 1" class="space-y-5">
            <div>
              <label for="projectName" class="label">{{ 'projects.name' | translate }} *</label>
              <input
                id="projectName"
                type="text"
                class="input"
                [(ngModel)]="projectName"
                [class.border-rose-300]="!projectName.trim() && submitted"
                placeholder="{{ 'projects.createModal.enterName' | translate }}" />
              <div *ngIf="!projectName.trim() && submitted" class="mt-1 text-xs text-rose-700">
                {{ 'projects.name' | translate }} {{ 'common.required' | translate }}
              </div>
            </div>

            <div>
              <label class="label">{{ 'projects.createModal.type' | translate }} *</label>
              <div class="space-y-3 mt-2">
                <label class="flex items-center gap-3 cursor-pointer p-3 border border-slate-300 hover:bg-slate-50" [class.border-slate-900]="projectType === 'template'" [class.bg-slate-50]="projectType === 'template'">
                  <input
                    type="radio"
                    name="projectType"
                    value="template"
                    [(ngModel)]="projectType"
                    class="w-4 h-4 text-blue-600 border-slate-400 focus:ring-1 focus:ring-blue-500" />
                  <span class="text-sm font-medium text-slate-900">{{ 'projects.createModal.typeTemplate' | translate }}</span>
                </label>
                <label class="flex items-center gap-3 cursor-pointer p-3 border border-slate-300 hover:bg-slate-50" [class.border-slate-900]="projectType === 'side'" [class.bg-slate-50]="projectType === 'side'">
                  <input
                    type="radio"
                    name="projectType"
                    value="side"
                    [(ngModel)]="projectType"
                    class="w-4 h-4 text-blue-600 border-slate-400 focus:ring-1 focus:ring-blue-500" />
                  <span class="text-sm font-medium text-slate-900">{{ 'projects.createModal.typeSide' | translate }}</span>
                </label>
              </div>
              <div *ngIf="!projectType && submitted" class="mt-1 text-xs text-rose-700">
                {{ 'projects.createModal.type' | translate }} {{ 'common.required' | translate }}
              </div>
            </div>

            <div class="flex gap-3 pt-4">
              <button
                type="button"
                (click)="nextStep()"
                [disabled]="!canProceedStep1()"
                class="btn-primary flex-1"
                [class.opacity-50]="!canProceedStep1()"
                [class.cursor-not-allowed]="!canProceedStep1()">
                {{ 'common.next' | translate }}
              </button>
              <button
                type="button"
                (click)="close()"
                class="btn-secondary px-6">
                {{ 'common.cancel' | translate }}
              </button>
            </div>
          </div>

          <!-- Step 2: Template Selection (only if type is 'template') -->
          <div *ngIf="currentStep === 2 && projectType === 'template'" class="space-y-5">
            <div>
              <label class="label">{{ 'projects.createModal.selectTemplate' | translate }}</label>
              <div class="grid grid-cols-4 gap-3 mt-2">
                <button
                  *ngFor="let template of templates"
                  type="button"
                  (click)="selectTemplate(template)"
                  class="p-3 border-2 border-slate-300 hover:bg-slate-50 hover:border-slate-900 bg-white transition-colors aspect-square flex items-center justify-center"
                  [class.bg-slate-50]="selectedTemplate === template"
                  [class.border-slate-900]="selectedTemplate === template"
                  [class.border-dashed]="selectedTemplate === template">
                  <img 
                    [src]="getTemplateImagePath(template)" 
                    [alt]="template"
                    class="w-full h-full object-contain"
                    loading="lazy" />
                </button>
                <div *ngIf="templates.length === 0" class="col-span-4 text-center py-8 text-slate-500 text-sm">
                  {{ 'projects.createModal.noTemplates' | translate }}
                </div>
              </div>
            </div>

            <div class="flex gap-3 pt-4">
              <button
                type="button"
                (click)="prevStep()"
                class="btn-secondary">
                {{ 'common.prev' | translate }}
              </button>
              <button
                type="button"
                (click)="nextStep()"
                [disabled]="!selectedTemplate"
                class="btn-primary flex-1"
                [class.opacity-50]="!selectedTemplate"
                [class.cursor-not-allowed]="!selectedTemplate">
                {{ 'common.next' | translate }}
              </button>
              <button
                type="button"
                (click)="close()"
                class="btn-secondary px-6">
                {{ 'common.cancel' | translate }}
              </button>
            </div>
          </div>

          <!-- Step 3: Configure Side Lengths (only if type is 'template') -->
          <div *ngIf="currentStep === 3 && projectType === 'template' && selectedTemplate" class="space-y-5">
            <div class="flex gap-6 items-start">
              <!-- Template SVG on the left -->
              <div class="flex-1 flex items-center justify-start py-4">
                <div class="w-full max-w-sm">
                  <img 
                    [src]="getTemplateDetailedImagePath(selectedTemplate)" 
                    [alt]="selectedTemplate"
                    class="w-full h-auto"
                    loading="lazy" />
                </div>
              </div>

              <!-- Form on the right -->
              <div class="w-64 bg-white border-2 border-slate-300 p-3 flex-shrink-0">
                <h3 class="text-base font-semibold mb-3 text-slate-900">{{ 'projects.createModal.configureSides' | translate }}</h3>
                
                <div *ngIf="templateConfigLoading" class="text-center py-4 text-slate-600">
                  {{ 'common.loading' | translate }}
                </div>

                <div *ngIf="!templateConfigLoading && templateConfig" class="space-y-4">
                  <!-- New structure: sides directly in config -->
                  <div *ngIf="templateConfig.sides && templateConfig.sides.length > 0" class="space-y-2.5">
                    <div *ngFor="let side of templateConfig.sides" class="flex items-center gap-2">
                      <label 
                        class="text-sm flex-1 min-w-0"
                        [style.color]="side.color || '#1e293b'">
                        <span class="block truncate font-medium">{{ side.name }}</span>
                      </label>
                      <input
                        type="number"
                        [ngModel]="getSideLength(side.id)"
                        (ngModelChange)="onSideLengthChange(side.id, $event)"
                        [name]="'side-' + side.id"
                        min="0"
                        step="0.1"
                        class="w-20 px-2 py-1 border-2 text-sm focus:outline-none transition-colors"
                        [style.borderColor]="side.color || '#cbd5e1'"
                        [style.color]="side.color || '#1e293b'"
                        [style.boxShadow]="'0 0 0 2px ' + (side.color ? side.color + '40' : '#3b82f640')"
                        [attr.data-color]="side.color"
                        placeholder="0.0"
                        (focus)="onInputFocus($event, side.color)"
                        (blur)="onInputBlur($event, side.color)" />
                      <span class="text-xs text-slate-500">m</span>
                    </div>
                  </div>
                  
                  <!-- Old structure: sections with sides (backward compatibility) -->
                  <div *ngIf="templateConfig.sections && templateConfig.sections.length > 0">
                    <div *ngFor="let section of templateConfig.sections" class="border-b border-slate-200 pb-4 mb-4 last:border-b-0 last:pb-0 last:mb-0">
                      <h4 class="font-medium text-slate-900 mb-2">{{ section.name }}</h4>
                      <div class="space-y-2">
                        <div *ngFor="let side of getUniqueSides(section.sides)" class="flex items-center gap-2">
                          <label class="text-sm text-slate-700 flex-1 min-w-0">
                            <span class="block truncate">{{ side.name }}</span>
                            <span *ngIf="side.sharedWith" class="text-xs text-slate-500">({{ 'projects.createModal.shared' | translate }})</span>
                          </label>
                          <input
                            type="number"
                            [ngModel]="getSideLength(side.id)"
                            (ngModelChange)="onSideLengthChange(side.id, $event)"
                            [name]="'side-' + side.id"
                            min="0"
                            step="0.1"
                            class="w-24 px-2 py-1 border border-slate-300 text-sm"
                            [disabled]="isSideDisabled(side)" />
                          <span class="text-xs text-slate-500">m</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div *ngIf="!templateConfigLoading && !templateConfig" class="text-center py-4 text-slate-500 text-sm">
                  {{ 'projects.createModal.configNotFound' | translate }}
                </div>
              </div>
            </div>

            <div class="flex gap-3 pt-4">
              <button
                type="button"
                (click)="prevStep()"
                class="btn-secondary">
                {{ 'common.prev' | translate }}
              </button>
              <button
                type="button"
                (click)="create()"
                [disabled]="!canCreate()"
                class="btn-primary flex-1"
                [class.opacity-50]="!canCreate()"
                [class.cursor-not-allowed]="!canCreate()">
                {{ 'projects.create' | translate }}
              </button>
              <button
                type="button"
                (click)="close()"
                class="btn-secondary px-6">
                {{ 'common.cancel' | translate }}
              </button>
            </div>
          </div>

          <!-- Final Step: Create (if type is 'side') -->
          <div *ngIf="currentStep === 2 && projectType === 'side'" class="space-y-5">
            <div class="text-sm text-slate-600">
              {{ 'projects.createModal.sideDescription' | translate }}
            </div>

            <div class="flex gap-3 pt-4">
              <button
                type="button"
                (click)="prevStep()"
                class="btn-secondary">
                {{ 'common.prev' | translate }}
              </button>
              <button
                type="button"
                (click)="create()"
                [disabled]="!canCreate()"
                class="btn-primary flex-1"
                [class.opacity-50]="!canCreate()"
                [class.cursor-not-allowed]="!canCreate()">
                {{ 'projects.create' | translate }}
              </button>
              <button
                type="button"
                (click)="close()"
                class="btn-secondary px-6">
                {{ 'common.cancel' | translate }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [``]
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
  onSideLengthChange(sideId: string, value: number | string | null | undefined): void {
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

    this.createProject.emit(data);
    this.close();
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
          // Determine which scale factor to use based on the line's properties
          const sideId = geo.properties?.name?.toLowerCase() || geo.properties?.group?.toLowerCase();
          const scaleX = scaleFactors['l'] || scaleFactors[sideId] || 1;
          const scaleY = scaleFactors['a'] || scaleFactors['b'] || scaleFactors[sideId] || 1;
          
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
