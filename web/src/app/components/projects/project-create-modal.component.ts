import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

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
              <div class="grid grid-cols-2 gap-3 mt-2">
                <button
                  *ngFor="let template of templates"
                  type="button"
                  (click)="selectTemplate(template)"
                  class="p-4 border border-slate-300 hover:bg-slate-50 hover:border-slate-900 text-left"
                  [class.bg-slate-50]="selectedTemplate === template"
                  [class.border-slate-900]="selectedTemplate === template">
                  <div class="font-medium text-slate-900">{{ template }}</div>
                </button>
                <div *ngIf="templates.length === 0" class="col-span-2 text-center py-8 text-slate-500 text-sm">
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
export class ProjectCreateModalComponent {
  @Input() isOpen = false;
  @Output() isOpenChange = new EventEmitter<boolean>();
  @Output() createProject = new EventEmitter<{ name: string; type: ProjectCreateType; template?: string }>();

  currentStep = 1;
  projectName = '';
  projectType: ProjectCreateType | '' = '';
  selectedTemplate: string | null = null;
  submitted = false;

  // TODO: This will be populated later when templates are implemented
  templates: string[] = [];

  constructor(private translate: TranslateService) {}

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
  }

  canProceedStep1(): boolean {
    return !!this.projectName.trim() && !!this.projectType;
  }

  nextStep(): void {
    this.submitted = true;
    if (!this.canProceedStep1()) {
      return;
    }
    this.currentStep = 2;
  }

  prevStep(): void {
    this.currentStep = 1;
  }

  selectTemplate(template: string): void {
    this.selectedTemplate = template;
  }

  canCreate(): boolean {
    if (this.projectType === 'template') {
      return !!this.selectedTemplate;
    }
    return true; // For 'side' type, no template selection needed
  }

  create(): void {
    if (!this.canCreate()) {
      return;
    }

    const data: { name: string; type: ProjectCreateType; template?: string } = {
      name: this.projectName.trim(),
      type: this.projectType as ProjectCreateType
    };

    if (this.projectType === 'template' && this.selectedTemplate) {
      data.template = this.selectedTemplate;
    }

    this.createProject.emit(data);
    this.close();
  }
}
