import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthenticatedLayoutComponent } from '../layout/authenticated-layout.component';
import { FormsModule } from '@angular/forms';
import { ProjectItem, ProjectService } from '../../services/project.service';

import Map from 'ol/Map';
import View from 'ol/View';
import { Projection, addProjection } from 'ol/proj';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { Stroke, Style } from 'ol/style';
import Feature from 'ol/Feature';
import LineString from 'ol/geom/LineString';
import { unByKey } from 'ol/Observable';

@Component({
  selector: 'app-project-editor',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, AuthenticatedLayoutComponent, FormsModule],
  templateUrl: './project-editor.component.html',
  styleUrl: './project-editor.component.scss'
})
export class ProjectEditorComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapEl', { static: true }) mapEl!: ElementRef<HTMLDivElement>;

  projectId: number | null = null;
  projectName: string = '';
  private map?: Map;
  private vectorSource?: VectorSource;
  private axisSource?: VectorSource;
  private axisLayer?: VectorLayer<VectorSource>;
  private gridSource?: VectorSource;
  private gridLayer?: VectorLayer<VectorSource>;
  private axisListenerKey?: any;
  private gridListenerKey?: any;

  sidebarVisible = true;
  items: ProjectItem[] = [];
  itemsLoading = false;
  selectedItemId: number | null = null;
  editingItemId: number | null = null;
  editingItemName = '';
  savingItem = false;
  saving = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private translate: TranslateService,
    private projectService: ProjectService,
    private cdr: ChangeDetectorRef
  ) {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = idParam ? Number(idParam) : NaN;
    this.projectId = Number.isFinite(id) ? id : null;
  }

  ngAfterViewInit(): void {
    // "Zero" projection in meters with specified extents
    const extent: [number, number, number, number] = [-1, -1, 100, 100];
    const projection = new Projection({
      code: 'ZERO',
      units: 'm',
      extent
    });
    addProjection(projection);

    this.vectorSource = new VectorSource();
    const vectorLayer = new VectorLayer({ source: this.vectorSource });

    // Custom grid layer instead of Graticule (Graticule doesn't work with custom projections)
    this.gridSource = new VectorSource();
    this.gridLayer = new VectorLayer({
      source: this.gridSource,
      style: new Style({
        stroke: new Stroke({
          color: 'rgba(0, 0, 0, 0.3)',
          width: 1,
          lineDash: [2, 2]
        })
      })
    });

    // ---- Axis layer (X/Y) ----
    // Source - https://stackoverflow.com/a
    // Posted by Jose Hermosilla Rodrigo
    // Retrieved 2026-01-20, License - CC BY-SA 4.0
    const xAxisStyle = new Style({
      stroke: new Stroke({ color: 'red', width: 2 })
    });
    const yAxisStyle = new Style({
      stroke: new Stroke({ color: 'green', width: 2 })
    });

    this.axisSource = new VectorSource();
    this.axisLayer = new VectorLayer({ source: this.axisSource });
    this.axisLayer.setStyle((feature) => (feature.get('axis') === 'x' ? xAxisStyle : yAxisStyle));

    this.map = new Map({
      target: this.mapEl.nativeElement,
      layers: [this.gridLayer, this.axisLayer, vectorLayer],
      view: new View({
        projection,
        center: [0, 0],
        zoom: 2,
        extent
      })
    });

    this.drawAxis();
    this.drawGrid();
    this.loadProject();
    // Load items immediately, and retry if needed
    this.loadItems();
  }

  loadProject(): void {
    if (!this.projectId) return;
    this.projectService.getProject(this.projectId).subscribe({
      next: (project) => {
        this.projectName = project.name;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading project:', error);
      }
    });
  }

  toggleSidebar(): void {
    this.sidebarVisible = !this.sidebarVisible;
  }

  saveProject(): void {
    if (!this.projectId) return;
    if (this.saving) return;

    this.saving = true;
    // Save all items
    const savePromises = this.items.map(item => {
      return this.projectService.updateProjectItem(this.projectId!, item.id, {
        name: item.name,
        data: item.data ?? undefined
      }).toPromise();
    });

    Promise.all(savePromises).then(() => {
      this.saving = false;
      alert(this.translate.instant('projects.editor.saved') || 'Проект сохранен');
    }).catch((error) => {
      console.error('Error saving project:', error);
      this.saving = false;
      alert(this.translate.instant('errors.failedSaveProject') || 'Не удалось сохранить проект');
    });
  }

  ngOnDestroy(): void {
    this.removeAxis();
    this.removeGrid();
    this.map?.setTarget(undefined);
    this.map = undefined;
  }

  goBack(): void {
    this.router.navigate(['/projects']);
  }

  private removeAxis(): void {
    if (this.axisSource) this.axisSource.clear();
    if (this.axisListenerKey && this.map) {
      unByKey(this.axisListenerKey);
    }
    this.axisListenerKey = null;
  }

  private removeGrid(): void {
    if (this.gridSource) this.gridSource.clear();
    if (this.gridListenerKey && this.map) {
      unByKey(this.gridListenerKey);
    }
    this.gridListenerKey = null;
  }

  private drawAxis(): void {
    if (!this.map || !this.axisSource) return;
    const view = this.map.getView();

    const draw = () => {
      if (!this.map || !this.axisSource) return;
      this.axisSource.clear();

      const [xmin, ymin, xmax, ymax] = view.calculateExtent(this.map.getSize());

      // In ZERO projection, axes are at x=0 and y=0 (world coordinates)
      const axisX = new LineString([[xmin, 0], [xmax, 0]]);
      const axisY = new LineString([[0, ymin], [0, ymax]]);

      const featureX = new Feature({ geometry: axisX });
      featureX.set('axis', 'x');
      const featureY = new Feature({ geometry: axisY });
      featureY.set('axis', 'y');

      this.axisSource.addFeatures([featureX, featureY]);
    };

    this.axisListenerKey = view.on('change', draw);
    draw();
  }

  private drawGrid(): void {
    if (!this.map || !this.gridSource) return;
    const view = this.map.getView();

    const draw = () => {
      if (!this.map || !this.gridSource) return;
      this.gridSource.clear();

      const [xmin, ymin, xmax, ymax] = view.calculateExtent(this.map.getSize());
      
      // Grid spacing (adjust as needed)
      const gridSpacing = 10;

      // Vertical grid lines
      for (let x = Math.floor(xmin / gridSpacing) * gridSpacing; x <= xmax; x += gridSpacing) {
        if (Math.abs(x) < 0.01) continue; // Skip axis line
        const line = new LineString([[x, ymin], [x, ymax]]);
        const feature = new Feature({ geometry: line });
        this.gridSource.addFeature(feature);
      }

      // Horizontal grid lines
      for (let y = Math.floor(ymin / gridSpacing) * gridSpacing; y <= ymax; y += gridSpacing) {
        if (Math.abs(y) < 0.01) continue; // Skip axis line
        const line = new LineString([[xmin, y], [xmax, y]]);
        const feature = new Feature({ geometry: line });
        this.gridSource.addFeature(feature);
      }
    };

    this.gridListenerKey = view.on('change', draw);
    draw();
  }

  private loadItems(): void {
    if (!this.projectId) return;
    this.itemsLoading = true;
    this.cdr.detectChanges();
    
    this.projectService.getProjectItemsPage(this.projectId, 0, 1000).subscribe({
      next: (res) => {
        this.items = res.content ?? [];
        this.itemsLoading = false;
        this.cdr.detectChanges();
        console.log('Loaded project items:', this.items.length, this.items);
      },
      error: (error) => {
        console.error('Error loading project items:', error);
        this.itemsLoading = false;
        this.cdr.detectChanges();
        // Retry after a short delay if items are not loaded
        setTimeout(() => {
          if (this.projectId && this.items.length === 0) {
            console.log('Retrying to load items...');
            this.loadItems();
          }
        }, 1000);
      }
    });
  }

  selectItem(itemId: number): void {
    this.selectedItemId = itemId;
  }

  createItem(): void {
    if (!this.projectId) return;
    const name = prompt(this.translate.instant('projects.items.enterName'));
    if (!name || !name.trim()) return;

    this.projectService.createProjectItem(this.projectId, { name: name.trim(), data: null as any }).subscribe({
      next: (created) => {
        this.items = [created, ...this.items];
        this.selectedItemId = created.id;
      },
      error: (error) => {
        console.error('Error creating project item:', error);
        alert(this.translate.instant('errors.failedCreateProjectItem') || 'Не удалось создать элемент проекта');
      }
    });
  }

  startItemEdit(item: ProjectItem): void {
    this.editingItemId = item.id;
    this.editingItemName = item.name ?? '';
  }

  cancelItemEdit(): void {
    this.editingItemId = null;
    this.editingItemName = '';
    this.savingItem = false;
  }

  saveItemName(item: ProjectItem): void {
    if (!this.projectId) return;
    if (this.savingItem) return;

    const name = (this.editingItemName || '').trim();
    if (!name) return;

    this.savingItem = true;
    this.projectService.updateProjectItem(this.projectId, item.id, { name, data: item.data ?? undefined }).subscribe({
      next: (updated) => {
        item.name = updated.name;
        this.cancelItemEdit();
      },
      error: (error) => {
        console.error('Error updating project item:', error);
        this.savingItem = false;
        alert(this.translate.instant('errors.failedUpdateProjectItem') || 'Не удалось обновить элемент проекта');
      }
    });
  }
}

