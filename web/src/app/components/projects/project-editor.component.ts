import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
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
import Graticule from 'ol/layer/Graticule';
import { Stroke } from 'ol/style';
import Feature from 'ol/Feature';
import LineString from 'ol/geom/LineString';
import Style from 'ol/style/Style';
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
  private map?: Map;
  private vectorSource?: VectorSource;
  private axisSource?: VectorSource;
  private axisLayer?: VectorLayer<VectorSource>;
  private axisListenerKey?: any;

  items: ProjectItem[] = [];
  itemsLoading = false;
  selectedItemId: number | null = null;
  editingItemId: number | null = null;
  editingItemName = '';
  savingItem = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private translate: TranslateService,
    private projectService: ProjectService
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

    const graticule = new Graticule({
        // FIX: Wrap the object in a new Stroke() constructor
        strokeStyle: new Stroke({
            color: 'rgba(0, 0, 0, 0.7)',
            width: 1,
            lineDash: [1, 1] 
        }),
        // Use 'intervals' instead of 'step' for specific spacing
        // Note: Standard Graticule intervals are in degrees, not meters.
        intervals: [0.00001] // Approximately 1.1 meters at the equator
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
      layers: [graticule, this.axisLayer, vectorLayer],
      view: new View({
        projection,
        center: [0, 0],
        zoom: 2,
        extent
      })
    });

    this.drawAxis();
    this.loadItems();
  }

  ngOnDestroy(): void {
    this.removeAxis();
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

  private loadItems(): void {
    if (!this.projectId) return;
    this.itemsLoading = true;
    this.projectService.getProjectItemsPage(this.projectId, 0, 1000).subscribe({
      next: (res) => {
        this.items = res.content ?? [];
        this.itemsLoading = false;
      },
      error: (error) => {
        console.error('Error loading project items:', error);
        this.itemsLoading = false;
        alert(this.translate.instant('errors.failedLoadProjectItems') || 'Не удалось загрузить элементы проекта');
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

